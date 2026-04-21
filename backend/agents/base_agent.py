"""
GeM Procurement System - Base Agent
Abstract base class that all 8 AI agents extend.
"""

import time
import uuid
from abc import ABC, abstractmethod
from typing import Any
from loguru import logger
from services.ai_service import AIService


class AgentConnectionError(Exception):
    """Raised when an agent fails due to a network/connection issue."""
    pass


STRICT_JSON_SUFFIX = (
    "\n\nSTRICT VALIDATION RULES:\n"
    "- Use ONLY provided input JSON\n"
    "- If any field like price, vendor_id, timestamp is missing -> return ERROR\n"
    "- NEVER output ₹0 unless explicitly present in input\n"
    "- NEVER generate fake vendor (e.g., ABC Corp)\n"
    "- NEVER change numeric values\n"
    "- Output must be valid JSON only\n"
    "\nVALIDATOR PROMPT:\n"
    "Check:\n"
    "- Is JSON valid?\n"
    "- Are all prices non-zero?\n"
    "- Any unknown vendor?\n"
    "If issue -> return ERROR\n"
    "\nIMPORTANT: Respond ONLY with a valid JSON object. "
    "Do not include any markdown formatting, code fences, explanations, or introductory text. "
    "Your entire response must be parseable by json.loads()."
)


class BaseAgent(ABC):
    """Abstract base agent with shared AI inference and execution tracking."""

    AGENT_NAME: str = "base"
    AGENT_ALIAS: str = "Base Agent"
    DESCRIPTION: str = ""

    def __init__(self, ai_service: AIService):
        self.ai = ai_service
        self.agent_id = str(uuid.uuid4())

    @abstractmethod
    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        ...

    async def run(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Wrapper that tracks execution time and handles errors."""
        start = time.time()
        try:
            result = await self.execute(payload)
            elapsed = int((time.time() - start) * 1000)
            logger.info(f"Agent [{self.AGENT_NAME}] completed in {elapsed}ms")
            return {
                "agent": self.AGENT_NAME,
                "alias": self.AGENT_ALIAS,
                "success": True,
                "result": result,
                "processing_time_ms": elapsed,
            }
        except (ConnectionError, OSError, TimeoutError) as e:
            elapsed = int((time.time() - start) * 1000)
            logger.error(f"Agent [{self.AGENT_NAME}] NETWORK FAILURE: {e}")
            raise AgentConnectionError(f"Agent [{self.AGENT_NAME}] network failure: {e}") from e
        except RuntimeError as e:
            elapsed = int((time.time() - start) * 1000)
            error_msg = str(e).lower()
            if any(kw in error_msg for kw in ["unavailable", "connection", "backend"]):
                logger.error(f"Agent [{self.AGENT_NAME}] AI SERVICE UNAVAILABLE: {e}")
                raise AgentConnectionError(f"Agent [{self.AGENT_NAME}] AI service unavailable: {e}") from e
            logger.error(f"Agent [{self.AGENT_NAME}] failed: {e}")
            raise AgentConnectionError(f"Agent [{self.AGENT_NAME}] failed: {e}") from e
        except Exception as e:
            elapsed = int((time.time() - start) * 1000)
            error_msg = str(e).lower()
            if any(kw in error_msg for kw in ["connect", "timeout", "refused", "reset", "unavailable", "network"]):
                logger.error(f"Agent [{self.AGENT_NAME}] CONNECTION ERROR: {e}")
                raise AgentConnectionError(f"Agent [{self.AGENT_NAME}] connection error: {e}") from e
            logger.error(f"Agent [{self.AGENT_NAME}] failed: {e}")
            return {
                "agent": self.AGENT_NAME, "alias": self.AGENT_ALIAS,
                "success": False, "error": str(e), "processing_time_ms": elapsed,
            }

    def _build_system_prompt(self) -> str:
        return (
            "You are an AI assistant for the Government e-Marketplace (GeM) procurement system in India. "
            "You help government procurement officers make data-driven, transparent, and compliant decisions. "
            "Always follow GFR 2017 (General Financial Rules), CVC guidelines, and GeM policies. "
            "Respond ONLY with a valid JSON object. Do not include any markdown formatting, "
            "code fences, explanations, or introductory text. Your entire response must be parseable by json.loads().\n"
            "STRICT VALIDATION RULES:\n"
            "- Use ONLY provided input JSON\n"
            "- If any field like price, vendor_id, timestamp is missing -> return ERROR\n"
            "- NEVER output ₹0 unless explicitly present in input\n"
            "- NEVER generate fake vendor (e.g., ABC Corp)\n"
            "- NEVER change numeric values\n"
            "- Output must be valid JSON only\n"
            "\nVALIDATOR PROMPT:\n"
            "Check:\n"
            "- Is JSON valid?\n"
            "- Are all prices non-zero?\n"
            "- Any unknown vendor?\n"
            "If issue -> return ERROR"
        )
