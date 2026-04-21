"""
GeM Procurement System - Vision / OCR Service
Handles scanned documents, photographed certificates, and image-based text extraction.

Backends (in priority order):
1. Ollama LLaVA (local, private, free)
2. Gemini Vision API (cloud fallback)
3. Basic pytesseract (offline emergency fallback)

CRPF Rule: "The system must handle scanned documents and photographs, not only digital text."
"""

import base64
import io
import time
from pathlib import Path
from typing import Any

import httpx
from loguru import logger
from tenacity import retry, stop_after_attempt, wait_exponential

from config import get_settings

settings = get_settings()


class VisionService:
    """
    Multi-backend OCR and document understanding service.

    Supports:
    - Extracting text from scanned PDFs, certificates, photos
    - Classifying document types (certificate, ID card, financial statement, etc.)
    - Validating document authenticity indicators
    - Extracting structured data (dates, amounts, registration numbers)
    """

    def __init__(self):
        self.ollama_url = settings.ollama_base_url
        self.gemini_key = settings.gemini_api_key
        self.gemini_model = settings.gemini_model
        self._client = httpx.AsyncClient(timeout=120.0)

    async def extract_text(
        self,
        image_data: bytes,
        filename: str = "document.jpg",
        context: str = "government procurement document",
    ) -> dict[str, Any]:
        """
        Extract text and structured data from an image/scan.

        Args:
            image_data: Raw image bytes (JPEG, PNG, PDF page)
            filename: Original filename for type detection
            context: What kind of document this is expected to be

        Returns:
            Dict with 'extracted_text', 'structured_data', 'confidence',
            'document_type', 'quality_assessment', 'model_used'
        """
        start_time = time.time()

        prompt = f"""You are an expert OCR and document analysis system for Indian Government procurement (GeM portal).

Analyze this scanned/photographed document carefully. The expected context is: {context}
Filename: {filename}

Extract ALL text visible in the document. Then provide structured analysis.

Return a JSON response:
{{
  "extracted_text": "Full text extracted from the document, preserving layout where possible",
  "document_type": "certificate|financial_statement|id_card|invoice|registration|tender_document|photo_evidence|unknown",
  "structured_data": {{
    "company_name": "if found",
    "registration_number": "if found (GSTIN, PAN, MSME Reg, etc.)",
    "dates": ["list of dates found in DD/MM/YYYY format"],
    "amounts": ["list of monetary amounts found"],
    "validity_period": "if applicable",
    "issuing_authority": "if found",
    "key_fields": {{"field_name": "field_value"}}
  }},
  "confidence": 0.0-1.0,
  "quality_assessment": {{
    "readability": "good|moderate|poor|unreadable",
    "issues": ["blur", "low_resolution", "partial_crop", "skewed", "watermarked"],
    "recommendation": "accept|needs_review|reject_reupload"
  }},
  "reasoning": "Explain what you see in the document and how you extracted the data. If anything is unclear, explain what and why."
}}

If you cannot read parts of the document, set confidence low and put recommendation as "needs_review".
NEVER silently reject - always send unclear items for manual review."""

        # Encode image to base64
        image_b64 = base64.b64encode(image_data).decode("utf-8")

        # Determine MIME type from filename
        ext = Path(filename).suffix.lower()
        mime_map = {
            ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
            ".png": "image/png", ".gif": "image/gif",
            ".webp": "image/webp", ".pdf": "application/pdf",
            ".tiff": "image/tiff", ".tif": "image/tiff",
            ".bmp": "image/bmp",
        }
        mime_type = mime_map.get(ext, "image/jpeg")

        # --- Try Ollama LLaVA first (local, private) ---
        try:
            result = await self._call_ollama_vision(prompt, image_b64)
            latency = int((time.time() - start_time) * 1000)
            logger.info(f"Vision OCR via Ollama LLaVA in {latency}ms")
            return self._parse_vision_result(result, "ollama/llava", latency)
        except Exception as e:
            logger.warning(f"Ollama LLaVA failed: {e}, falling back to Gemini Vision")

        # --- Fallback to Gemini Vision ---
        try:
            result = await self._call_gemini_vision(prompt, image_b64, mime_type)
            latency = int((time.time() - start_time) * 1000)
            logger.info(f"Vision OCR via Gemini Vision in {latency}ms")
            return self._parse_vision_result(result, f"gemini/{self.gemini_model}", latency)
        except Exception as e:
            logger.error(f"All vision backends failed: {e}")
            return {
                "extracted_text": "",
                "document_type": "unknown",
                "structured_data": {},
                "confidence": 0.0,
                "quality_assessment": {
                    "readability": "unreadable",
                    "issues": ["all_backends_failed"],
                    "recommendation": "needs_review",
                },
                "reasoning": f"Could not process document. Error: {str(e)}. Sending to manual review.",
                "model_used": "none",
                "latency_ms": int((time.time() - start_time) * 1000),
                "needs_manual_review": True,
            }

    async def classify_document(self, image_data: bytes, filename: str = "doc.jpg") -> dict:
        """Quick document classification without full OCR."""
        prompt = """Classify this document into one category:
- certificate (registration, compliance, quality)
- financial_statement (balance sheet, turnover, bank statement)
- id_card (PAN, Aadhaar, voter ID)
- invoice (purchase order, bill, receipt)
- registration (GSTIN, MSME, company incorporation)
- tender_document (bid document, technical specification)
- photo_evidence (site photo, product photo)
- unknown

Return JSON: {"document_type": "...", "confidence": 0.0-1.0, "reasoning": "why this classification"}"""

        image_b64 = base64.b64encode(image_data).decode("utf-8")

        try:
            result = await self._call_ollama_vision(prompt, image_b64)
            return self._parse_json_response(result)
        except Exception:
            try:
                ext = Path(filename).suffix.lower()
                mime = "image/jpeg" if ext in [".jpg", ".jpeg"] else "image/png"
                result = await self._call_gemini_vision(prompt, image_b64, mime)
                return self._parse_json_response(result)
            except Exception as e:
                return {"document_type": "unknown", "confidence": 0.0, "reasoning": str(e)}

    async def validate_certificate(
        self,
        image_data: bytes,
        expected_type: str,
        required_fields: list[str] | None = None,
    ) -> dict[str, Any]:
        """
        Validate a specific certificate type against expected requirements.

        Args:
            image_data: Certificate image bytes
            expected_type: e.g., "GSTIN Certificate", "MSME Registration"
            required_fields: Fields that must be present

        Returns:
            Validation result with pass/fail, missing fields, and reasoning
        """
        fields_str = ", ".join(required_fields) if required_fields else "all standard fields"

        prompt = f"""You are validating a scanned/photographed {expected_type} for Indian Government procurement.

Required fields to find: {fields_str}

Analyze this document and return JSON:
{{
  "is_valid": true/false,
  "document_matches_type": true/false,
  "found_fields": {{"field_name": "extracted_value"}},
  "missing_fields": ["fields not found or unreadable"],
  "expiry_status": "valid|expired|not_applicable|cannot_determine",
  "authenticity_indicators": {{
    "has_letterhead": true/false,
    "has_stamp_seal": true/false,
    "has_signature": true/false,
    "has_registration_number": true/false
  }},
  "confidence": 0.0-1.0,
  "recommendation": "accept|needs_review|reject_reupload",
  "reasoning": "Detailed explanation of validation. If any field is unclear, explain what and why. Never silently reject."
}}"""

        image_b64 = base64.b64encode(image_data).decode("utf-8")

        try:
            result = await self._call_ollama_vision(prompt, image_b64)
            return self._parse_json_response(result)
        except Exception:
            try:
                result = await self._call_gemini_vision(prompt, image_b64, "image/jpeg")
                return self._parse_json_response(result)
            except Exception as e:
                return {
                    "is_valid": False,
                    "recommendation": "needs_review",
                    "reasoning": f"Vision processing failed: {e}. Sending for manual officer review.",
                    "confidence": 0.0,
                }

    # ---- Backend Callers ----

    @retry(stop=stop_after_attempt(2), wait=wait_exponential(min=1, max=5))
    async def _call_ollama_vision(self, prompt: str, image_b64: str) -> str:
        """Call Ollama with a vision model (LLaVA)."""
        response = await self._client.post(
            f"{self.ollama_url}/api/chat",
            json={
                "model": "llava:13b",
                "messages": [
                    {
                        "role": "user",
                        "content": prompt,
                        "images": [image_b64],
                    }
                ],
                "stream": False,
                "options": {"temperature": 0.1, "num_predict": 4096},
            },
        )
        response.raise_for_status()
        return response.json().get("message", {}).get("content", "")

    @retry(stop=stop_after_attempt(2), wait=wait_exponential(min=1, max=5))
    async def _call_gemini_vision(self, prompt: str, image_b64: str, mime_type: str) -> str:
        """Call Gemini Vision API for image understanding."""
        if not self.gemini_key:
            raise RuntimeError("Gemini API key not configured")

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.gemini_model}:generateContent?key={self.gemini_key}"
        )

        response = await self._client.post(
            url,
            json={
                "contents": [
                    {
                        "parts": [
                            {"text": prompt},
                            {
                                "inline_data": {
                                    "mime_type": mime_type,
                                    "data": image_b64,
                                }
                            },
                        ]
                    }
                ],
                "generationConfig": {"temperature": 0.1, "maxOutputTokens": 4096},
            },
        )
        response.raise_for_status()
        data = response.json()
        candidates = data.get("candidates", [])
        if candidates:
            parts = candidates[0].get("content", {}).get("parts", [])
            if parts:
                return parts[0].get("text", "")
        return ""

    # ---- Response Parsing ----

    def _parse_vision_result(self, raw: str, model: str, latency: int) -> dict:
        """Parse vision model output into structured result."""
        import json

        parsed = self._parse_json_response(raw)
        parsed["model_used"] = model
        parsed["latency_ms"] = latency

        # Auto-flag for manual review if confidence is low
        confidence = parsed.get("confidence", 0)
        quality = parsed.get("quality_assessment", {})
        recommendation = quality.get("recommendation", "needs_review")

        if confidence < 0.6 or recommendation == "needs_review":
            parsed["needs_manual_review"] = True
        else:
            parsed["needs_manual_review"] = False

        return parsed

    def _parse_json_response(self, content: str) -> dict:
        """Extract JSON from model response."""
        import json

        try:
            if "```json" in content:
                json_str = content.split("```json")[1].split("```")[0].strip()
                return json.loads(json_str)
            elif "```" in content:
                json_str = content.split("```")[1].split("```")[0].strip()
                return json.loads(json_str)
            else:
                return json.loads(content)
        except (json.JSONDecodeError, IndexError):
            return {"raw_text": content, "confidence": 0.3, "needs_manual_review": True}

    async def check_health(self) -> dict[str, str]:
        """Check vision backend availability."""
        status = {"ollama_llava": "unavailable", "gemini_vision": "unavailable"}
        try:
            resp = await self._client.get(f"{self.ollama_url}/api/tags", timeout=5.0)
            if resp.status_code == 200:
                models = [m.get("name", "") for m in resp.json().get("models", [])]
                if any("llava" in m for m in models):
                    status["ollama_llava"] = "connected"
                else:
                    status["ollama_llava"] = "model_not_pulled"
        except Exception:
            pass

        if self.gemini_key:
            status["gemini_vision"] = "configured"

        return status

    async def close(self):
        """Close HTTP client."""
        await self._client.aclose()
