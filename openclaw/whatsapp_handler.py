"""
GeM Procurement System - WhatsApp Handler
WhatsApp Business API integration for procurement officers.
"""

import httpx
from loguru import logger


class WhatsAppHandler:
    """WhatsApp Business API handler for GeM procurement notifications."""

    def __init__(self, phone_number_id: str, access_token: str,
                 api_base: str = "https://graph.facebook.com/v18.0"):
        self.phone_number_id = phone_number_id
        self.access_token = access_token
        self.api_base = api_base
        self._client = httpx.AsyncClient(timeout=30.0)

    async def send_text(self, to_phone: str, message: str) -> bool:
        """Send a text message via WhatsApp."""
        try:
            url = f"{self.api_base}/{self.phone_number_id}/messages"
            resp = await self._client.post(url, headers={
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json"
            }, json={
                "messaging_product": "whatsapp",
                "to": to_phone,
                "type": "text",
                "text": {"body": message}
            })
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"WhatsApp send failed: {e}")
            return False

    async def send_template(self, to_phone: str, template_name: str,
                            language: str = "en", components: list | None = None) -> bool:
        """Send a template message via WhatsApp (for notifications)."""
        try:
            url = f"{self.api_base}/{self.phone_number_id}/messages"
            payload = {
                "messaging_product": "whatsapp",
                "to": to_phone,
                "type": "template",
                "template": {
                    "name": template_name,
                    "language": {"code": language},
                }
            }
            if components:
                payload["template"]["components"] = components

            resp = await self._client.post(url, headers={
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json"
            }, json=payload)
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"WhatsApp template send failed: {e}")
            return False

    async def handle_incoming(self, webhook_body: dict) -> list[dict]:
        """Parse incoming WhatsApp webhook and extract messages."""
        messages = []
        for entry in webhook_body.get("entry", []):
            for change in entry.get("changes", []):
                value = change.get("value", {})
                for msg in value.get("messages", []):
                    messages.append({
                        "from": msg.get("from"),
                        "type": msg.get("type"),
                        "text": msg.get("text", {}).get("body", ""),
                        "timestamp": msg.get("timestamp"),
                    })
        return messages

    async def close(self):
        await self._client.aclose()
