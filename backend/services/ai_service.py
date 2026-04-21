"""
GeM Procurement System - AI Service
Production-grade LLM orchestration with Groq (primary) and Ollama (fallback).

Features:
- Multi-key rotation with automatic failover
- Rate limit detection and per-key cooldown
- Round-robin load balancing across API keys
- Automatic Groq → Ollama failover
- Response parsing with JSON extraction
- Health monitoring and key status tracking
"""

import json
import time
import asyncio
from typing import Any
from dataclasses import dataclass, field

import httpx
from loguru import logger
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from config import get_settings

settings = get_settings()

# Global LLM settings override from frontend
GLOBAL_LLM_OVERRIDE = {
    "engine": "groq",  # 'groq', 'ollama', 'custom'
    "custom_api_url": None,
    "custom_api_key": None,
    "custom_model": None
}

def set_llm_override(new_settings: dict):
    global GLOBAL_LLM_OVERRIDE
    GLOBAL_LLM_OVERRIDE.update(new_settings)
    logger.info(f"AI Service configuration updated to use {GLOBAL_LLM_OVERRIDE['engine']}")

def get_llm_override() -> dict:
    return GLOBAL_LLM_OVERRIDE


# ============================================
# API Key Manager with Rotation & Cooldown
# ============================================

@dataclass
class APIKeyState:
    """Tracks the health and usage of a single API key."""
    key: str
    label: str
    total_requests: int = 0
    total_errors: int = 0
    rate_limited_until: float = 0.0  # Unix timestamp
    consecutive_failures: int = 0
    last_used: float = 0.0
    is_disabled: bool = False

    @property
    def is_available(self) -> bool:
        """Check if this key is currently usable."""
        if self.is_disabled:
            return False
        if self.consecutive_failures >= 10:
            return False
        if time.time() < self.rate_limited_until:
            return False
        return True

    def record_success(self):
        """Mark a successful request."""
        self.total_requests += 1
        self.consecutive_failures = 0
        self.last_used = time.time()

    def record_rate_limit(self, cooldown_seconds: float = 60.0):
        """Mark a rate limit hit — put key on cooldown."""
        self.total_errors += 1
        self.rate_limited_until = time.time() + cooldown_seconds
        logger.warning(
            f"Key [{self.label}] rate-limited. Cooling down for {cooldown_seconds}s"
        )

    def record_failure(self):
        """Mark a generic failure."""
        self.total_errors += 1
        self.consecutive_failures += 1
        if self.consecutive_failures >= 10:
            logger.error(f"Key [{self.label}] disabled after 10 consecutive failures")


class APIKeyManager:
    """
    Manages multiple API keys with round-robin rotation and automatic failover.
    """

    def __init__(self, keys: list[dict[str, str]]):
        self._keys: list[APIKeyState] = [
            APIKeyState(key=k["key"], label=k["label"]) for k in keys
        ]
        self._current_index = 0
        self._lock = asyncio.Lock()

    @property
    def total_keys(self) -> int:
        return len(self._keys)

    @property
    def available_keys(self) -> int:
        return sum(1 for k in self._keys if k.is_available)

    def get_next_key(self) -> APIKeyState | tuple | None:
        """Get the next available API key using round-robin."""
        if not self._keys:
            return None

        for _ in range(len(self._keys)):
            key_state = self._keys[self._current_index]
            self._current_index = (self._current_index + 1) % len(self._keys)
            if key_state.is_available:
                return key_state

        soonest = min(
            (k for k in self._keys if not k.is_disabled),
            key=lambda k: k.rate_limited_until,
            default=None,
        )
        if soonest and soonest.rate_limited_until > 0:
            wait_time = max(0.1, soonest.rate_limited_until - time.time())
            logger.warning(f"All keys on cooldown. Shortest wait: {wait_time:.1f}s")
            return (-1, wait_time)
        return None

    def report_success(self, key_state: APIKeyState):
        key_state.record_success()

    def report_rate_limit(self, key_state: APIKeyState, retry_after: float = 60.0):
        key_state.record_rate_limit(retry_after)

    def report_failure(self, key_state: APIKeyState):
        key_state.record_failure()

    def get_status(self) -> list[dict]:
        return [
            {
                "label": k.label,
                "available": k.is_available,
                "total_requests": k.total_requests,
                "total_errors": k.total_errors,
                "consecutive_failures": k.consecutive_failures,
                "rate_limited": time.time() < k.rate_limited_until,
                "cooldown_remaining": max(0, k.rate_limited_until - time.time()),
            }
            for k in self._keys
        ]


# ============================================
# AI Service — Groq Primary, Ollama Fallback
# ============================================

class GroqRateLimitError(Exception):
    """Raised when Groq returns HTTP 429."""
    def __init__(self, retry_after: float = 60.0):
        self.retry_after = retry_after
        super().__init__(f"Rate limited. Retry after {retry_after}s")


class AIService:
    """
    AI inference service with production-grade multi-key Groq + Ollama failover.
    """

    GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(self):
        self.groq_model = settings.groq_model
        self.ollama_url = settings.ollama_base_url
        self.ollama_model = settings.ollama_model
        self._client = httpx.AsyncClient(timeout=120.0)

        groq_keys = settings.groq_api_keys_list
        self._key_manager = APIKeyManager(groq_keys)

        logger.info(
            f"AI Service initialized: {self._key_manager.total_keys} Groq keys, "
            f"model={self.groq_model}, fallback=Ollama/{self.ollama_model}"
        )

    async def generate(
        self,
        prompt: str,
        system_prompt: str | None = None,
        temperature: float = 0.3,
        max_tokens: int = 2048,
        response_format: str = "json",
    ) -> dict[str, Any]:
        """Generate AI response with automatic failover."""
        start_time = time.time()
        
        engine = GLOBAL_LLM_OVERRIDE.get("engine", "groq")
        if engine == "custom":
            return await self._execute_custom(prompt, system_prompt, temperature, max_tokens, response_format, start_time)
        elif engine == "ollama":
            return await self._execute_ollama_only(prompt, system_prompt, temperature, max_tokens, response_format, start_time)

        # ---- Try Groq with key rotation ----
        groq_error = None
        keys_tried = 0
        max_attempts = self._key_manager.total_keys * 3

        while keys_tried < max_attempts:
            next_key_result = self._key_manager.get_next_key()
            
            if next_key_result is None:
                logger.warning("No Groq API keys available, falling back to Ollama")
                break
                
            if isinstance(next_key_result, tuple):
                wait_time = next_key_result[1]
                logger.info(f"Rate limited across all keys. Pausing for {wait_time:.1f}s before retrying...")
                await asyncio.sleep(wait_time)
                # Don't increment keys_tried when just waiting
                continue
                
            key_state = next_key_result
            keys_tried += 1
            try:
                result = await self._call_groq(
                    key_state, prompt, system_prompt, temperature, max_tokens
                )
                self._key_manager.report_success(key_state)
                latency = int((time.time() - start_time) * 1000)
                logger.info(f"Groq [{key_state.label}] response in {latency}ms")
                return {
                    "content": self._parse_response(result, response_format),
                    "raw_content": result,
                    "model_used": f"groq/{self.groq_model}",
                    "key_used": key_state.label,
                    "tokens": {"prompt": 0, "completion": 0},
                    "latency_ms": latency,
                }
            except GroqRateLimitError as e:
                self._key_manager.report_rate_limit(key_state, e.retry_after)
                groq_error = e
                logger.warning(f"Groq key [{key_state.label}] rate-limited, rotating...")
                continue
            except Exception as e:
                self._key_manager.report_failure(key_state)
                groq_error = e
                logger.warning(f"Groq key [{key_state.label}] failed: {e}, trying next key...")
                continue

        # ---- Fallback to Ollama ----
        logger.info(
            f"All Groq keys exhausted (tried {keys_tried}), "
            f"falling back to Ollama. Last error: {groq_error}"
        )
        try:
            result = await self._call_ollama(prompt, system_prompt, temperature, max_tokens)
            latency = int((time.time() - start_time) * 1000)
            logger.info(f"Ollama fallback response in {latency}ms")
            return {
                "content": self._parse_response(result, response_format),
                "raw_content": result,
                "model_used": f"ollama/{self.ollama_model}",
                "key_used": "local",
                "tokens": {"prompt": 0, "completion": 0},
                "latency_ms": latency,
            }
        except Exception as ollama_err:
            logger.error(f"Both Groq and Ollama failed. Ollama error: {ollama_err}")
            raise RuntimeError(
                f"AI service unavailable. Groq: {groq_error}. Ollama: {ollama_err}"
            )

    async def _execute_ollama_only(self, prompt, system_prompt, temperature, max_tokens, response_format, start_time):
        try:
            result = await self._call_ollama(prompt, system_prompt, temperature, max_tokens)
            latency = int((time.time() - start_time) * 1000)
            
            model = self.ollama_model
            if GLOBAL_LLM_OVERRIDE.get("engine") == "ollama" and GLOBAL_LLM_OVERRIDE.get("custom_model"):
                model = GLOBAL_LLM_OVERRIDE.get("custom_model")
                
            return {
                "content": self._parse_response(result, response_format),
                "raw_content": result,
                "model_used": f"ollama/{model}",
                "key_used": "local",
                "tokens": {"prompt": 0, "completion": 0},
                "latency_ms": latency,
            }
        except Exception as e:
            logger.error(f"Ollama execution failed: {e}")
            raise RuntimeError(f"Ollama Local backend unavailable: {e}")

    async def _execute_custom(self, prompt, system_prompt, temperature, max_tokens, response_format, start_time):
        api_url = GLOBAL_LLM_OVERRIDE.get("custom_api_url")
        api_key = GLOBAL_LLM_OVERRIDE.get("custom_api_key")
        model = GLOBAL_LLM_OVERRIDE.get("custom_model")
        
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        headers = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"

        try:
            response = await self._client.post(
                api_url, headers=headers,
                json={"model": model, "messages": messages, "temperature": temperature, "max_tokens": max_tokens, "stream": False},
                timeout=120.0
            )
            response.raise_for_status()
            data = response.json()
            if "choices" in data:
                choices = data.get("choices", [])
                result = choices[0].get("message", {}).get("content", "") if choices else ""
            elif "message" in data:
                result = data.get("message", {}).get("content", "")
            elif "response" in data:
                result = data.get("response", "")
            else:
                result = str(data)
            latency = int((time.time() - start_time) * 1000)
            return {
                "content": self._parse_response(result, response_format),
                "raw_content": result,
                "model_used": f"custom/{model}",
                "key_used": "custom_key",
                "tokens": {"prompt": 0, "completion": 0},
                "latency_ms": latency,
            }
        except Exception as e:
            logger.error(f"Custom API execution failed: {e}")
            raise RuntimeError(f"Custom Backend unavailable: {e}")

    # ---- Groq API Call ----

    async def _call_groq(self, key_state, prompt, system_prompt, temperature, max_tokens) -> str:
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        try:
            response = await self._client.post(
                self.GROQ_API_URL,
                headers={"Authorization": f"Bearer {key_state.key}", "Content-Type": "application/json"},
                json={"model": self.groq_model, "messages": messages, "temperature": temperature, "max_tokens": max_tokens, "stream": False},
            )

            if response.status_code == 429:
                retry_after = float(response.headers.get("retry-after", "60"))
                raise GroqRateLimitError(retry_after)

            response.raise_for_status()
            data = response.json()
            choices = data.get("choices", [])
            if choices:
                return choices[0].get("message", {}).get("content", "")
            return ""

        except GroqRateLimitError:
            raise
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429:
                retry_after = float(e.response.headers.get("retry-after", "60"))
                raise GroqRateLimitError(retry_after)
            raise

    # ---- Ollama API Call ----

    @retry(
        stop=stop_after_attempt(2),
        wait=wait_exponential(min=1, max=5),
        retry=retry_if_exception_type(httpx.HTTPError),
    )
    async def _call_ollama(self, prompt, system_prompt, temperature, max_tokens) -> str:
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        engine = GLOBAL_LLM_OVERRIDE.get("engine", "groq")
        model = self.ollama_model
        if engine == "ollama" and GLOBAL_LLM_OVERRIDE.get("custom_model"):
            model = GLOBAL_LLM_OVERRIDE.get("custom_model")

        base_url = self.ollama_url
        if engine == "ollama" and GLOBAL_LLM_OVERRIDE.get("custom_api_url"):
            custom_url = GLOBAL_LLM_OVERRIDE.get("custom_api_url")
            if custom_url.endswith("/api/chat"):
                custom_url = custom_url[:-9]
            base_url = custom_url

        response = await self._client.post(
            f"{base_url}/api/chat",
            json={"model": model, "messages": messages, "stream": False, "options": {"temperature": temperature, "num_predict": max_tokens}},
            timeout=120.0
        )
        response.raise_for_status()
        data = response.json()
        return data.get("message", {}).get("content", "")

    # ---- Response Parsing ----

    def _parse_response(self, content: str, response_format: str) -> Any:
        """Parse AI response into expected format with strict JSON extraction."""
        if response_format == "json":
            if not content or not content.strip():
                logger.warning("Empty AI response received")
                return {"raw_text": "", "parse_error": True}
            
            cleaned = content.strip().lstrip('\ufeff')
            
            try:
                return json.loads(cleaned)
            except json.JSONDecodeError:
                pass
            
            try:
                if "```json" in cleaned:
                    json_str = cleaned.split("```json")[1].split("```")[0].strip()
                    return json.loads(json_str)
                elif "```" in cleaned:
                    json_str = cleaned.split("```")[1].split("```")[0].strip()
                    return json.loads(json_str)
            except (json.JSONDecodeError, IndexError):
                pass
            
            try:
                first_brace = cleaned.find('{')
                last_brace = cleaned.rfind('}')
                if first_brace != -1 and last_brace > first_brace:
                    json_str = cleaned[first_brace:last_brace + 1]
                    return json.loads(json_str)
            except json.JSONDecodeError:
                pass
            
            logger.warning("Failed to parse JSON from AI response, returning as raw text")
            return {"raw_text": content, "parse_error": True}
        return content

    # ---- Health & Monitoring ----

    async def check_health(self) -> dict[str, Any]:
        status = {
            "groq": "unavailable",
            "ollama": "unavailable",
            "groq_keys": self._key_manager.get_status(),
            "groq_keys_total": self._key_manager.total_keys,
            "groq_keys_available": self._key_manager.available_keys,
            "groq_model": self.groq_model,
            "ollama_model": self.ollama_model,
        }

        if self._key_manager.available_keys > 0:
            key_state = self._key_manager.get_next_key()
            if key_state and not isinstance(key_state, tuple):
                try:
                    response = await self._client.get(
                        "https://api.groq.com/openai/v1/models",
                        headers={"Authorization": f"Bearer {key_state.key}"},
                        timeout=10.0,
                    )
                    if response.status_code == 200:
                        status["groq"] = "connected"
                    elif response.status_code == 429:
                        status["groq"] = "rate_limited"
                    else:
                        status["groq"] = f"error_{response.status_code}"
                except Exception as e:
                    status["groq"] = f"error: {str(e)[:50]}"

        try:
            resp = await self._client.get(f"{self.ollama_url}/api/tags", timeout=5.0)
            if resp.status_code == 200:
                status["ollama"] = "connected"
        except Exception:
            pass

        return status

    async def close(self):
        """Close the HTTP client."""
        await self._client.aclose()
