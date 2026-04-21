"""
GeM Procurement System - Helper Utilities
"""

import uuid
from datetime import datetime, timezone


def generate_tender_number() -> str:
    """Generate a unique tender number in GeM format."""
    ts = datetime.now(timezone.utc).strftime("%Y%m%d")
    uid = uuid.uuid4().hex[:8].upper()
    return f"GEM/T/{ts}/{uid}"


def generate_bid_number() -> str:
    """Generate a unique bid number in GeM format."""
    ts = datetime.now(timezone.utc).strftime("%Y%m%d")
    uid = uuid.uuid4().hex[:8].upper()
    return f"GEM/B/{ts}/{uid}"
