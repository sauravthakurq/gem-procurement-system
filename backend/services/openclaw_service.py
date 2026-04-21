"""
GeM Procurement System - OpenClaw Service
Telegram + WhatsApp integration for officer communication.
"""

import httpx
from loguru import logger
from config import get_settings

settings = get_settings()


class OpenClawService:
    """Multi-channel messaging via Telegram and WhatsApp."""

    def __init__(self):
        self._client = httpx.AsyncClient(timeout=30.0)

    async def send_telegram(self, chat_id: int, message: str, parse_mode: str = "HTML") -> bool:
        """Send a message via Telegram Bot API."""
        if not settings.telegram_bot_token:
            logger.warning("Telegram bot token not configured")
            return False
        try:
            url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage"
            resp = await self._client.post(url, json={
                "chat_id": chat_id, "text": message, "parse_mode": parse_mode
            })
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"Telegram send failed: {e}")
            return False

    async def send_whatsapp(self, phone: str, message: str) -> bool:
        """Send a message via WhatsApp Business API."""
        if not settings.whatsapp_access_token:
            logger.warning("WhatsApp access token not configured")
            return False
        try:
            url = f"{settings.whatsapp_api_url}/{settings.whatsapp_phone_number_id}/messages"
            resp = await self._client.post(url, headers={
                "Authorization": f"Bearer {settings.whatsapp_access_token}",
                "Content-Type": "application/json"
            }, json={
                "messaging_product": "whatsapp",
                "to": phone,
                "type": "text",
                "text": {"body": message}
            })
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"WhatsApp send failed: {e}")
            return False

    async def notify_officer(self, user, message: str) -> dict:
        """Send notification to officer via all available channels."""
        results = {"dashboard": True}
        if user.telegram_chat_id:
            results["telegram"] = await self.send_telegram(user.telegram_chat_id, message)
        if user.whatsapp_number:
            results["whatsapp"] = await self.send_whatsapp(user.whatsapp_number, message)
        return results

    async def close(self):
        await self._client.aclose()
