"""
GeM Procurement System - Telegram Bot
Full-featured Telegram bot for procurement officers.

Commands:
  /start   - Welcome message and help
  /draft   - AI tender draft generation
  /scan    - Vendor background scan
  /evaluate - Bid evaluation
  /fraud   - Fraud detection analysis
  /price   - Fair price estimation
  /compliance - Compliance check
  /auction - Reverse auction monitoring
  /audit   - Audit trail query
  /status  - System & agent status
"""

import httpx
from loguru import logger


class TelegramBot:
    """Telegram bot interface for GeM procurement officers."""

    COMMANDS = {
        "/start": "Welcome to GeM AI Procurement System! 🏛️\n\nAvailable commands:\n"
                  "/draft <description> - Generate tender specs\n"
                  "/scan <vendor_id> - Background check\n"
                  "/evaluate <bid_id> - Evaluate a bid\n"
                  "/fraud <tender_id> - Check for fraud\n"
                  "/price <item> - Fair price analysis\n"
                  "/compliance <tender_id> - Compliance check\n"
                  "/auction <auction_id> - Monitor RA\n"
                  "/audit - View recent audit trail\n"
                  "/status - System status",
    }

    def __init__(self, bot_token: str, api_base_url: str = "http://localhost:8000"):
        self.bot_token = bot_token
        self.api_base = api_base_url
        self._client = httpx.AsyncClient(timeout=60.0)

    async def handle_message(self, chat_id: int, text: str) -> str:
        """Process incoming message and return response."""
        if not text:
            return "Please send a command. Type /start for help."

        # Check for known commands
        if text.strip() == "/start":
            return self.COMMANDS["/start"]

        if text.startswith("/status"):
            return await self._get_status()

        # Route to agent via API
        parts = text.split(" ", 1)
        command = parts[0].lower()
        payload = parts[1] if len(parts) > 1 else ""

        agent_map = {
            "/draft": "tender_drafter",
            "/scan": "vendor_scanner",
            "/evaluate": "bid_evaluator",
            "/fraud": "fraud_detector",
            "/price": "fair_price_ai",
            "/compliance": "compliance_auditor",
            "/auction": "ra_monitor",
            "/audit": "audit_engine",
        }

        agent_name = agent_map.get(command)
        if not agent_name:
            return "Unknown command. Type /start for available commands."

        try:
            resp = await self._client.post(
                f"{self.api_base}/api/v1/agents/invoke",
                json={
                    "agent_name": agent_name,
                    "action": "execute",
                    "payload": {"description": payload, "source": "telegram", "chat_id": chat_id}
                }
            )
            data = resp.json()
            if data.get("success"):
                return f"🤖 Agent: {agent_name}\n\n{self._format_result(data.get('data', {}))}"
            return f"❌ Error: {data.get('message', 'Unknown error')}"
        except Exception as e:
            logger.error(f"Telegram agent invocation failed: {e}")
            return f"⚠️ Service temporarily unavailable. Please try again."

    async def _get_status(self) -> str:
        """Get system status."""
        try:
            resp = await self._client.get(f"{self.api_base}/health")
            data = resp.json()
            return (
                f"🏛️ GeM AI Procurement System\n"
                f"Status: {data.get('status', 'unknown')}\n"
                f"Version: {data.get('version', '?')}\n"
                f"Agents Active: {data.get('agents_active', 0)}\n"
                f"Services: {data.get('services', {})}"
            )
        except Exception:
            return "⚠️ Unable to reach backend service."

    def _format_result(self, data: dict) -> str:
        """Format agent result for Telegram display."""
        if isinstance(data, dict):
            result = data.get("result", data)
            if isinstance(result, dict):
                lines = []
                for key, value in list(result.items())[:10]:
                    lines.append(f"• {key}: {value}")
                return "\n".join(lines) if lines else str(result)
            return str(result)
        return str(data)

    async def send_message(self, chat_id: int, text: str) -> bool:
        """Send a message to a Telegram chat."""
        try:
            url = f"https://api.telegram.org/bot{self.bot_token}/sendMessage"
            resp = await self._client.post(url, json={
                "chat_id": chat_id, "text": text, "parse_mode": "HTML"
            })
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"Telegram send failed: {e}")
            return False

    async def close(self):
        await self._client.aclose()
