"""
GeM Procurement System - AI Agents Package
8 independent AI agents for procurement automation.
"""

from agents.base_agent import BaseAgent
from agents.tender_drafter import TenderDrafter
from agents.vendor_scanner import VendorScanner
from agents.bid_evaluator import BidEvaluator
from agents.fraud_detector import FraudDetector
from agents.fair_price_ai import FairPriceAI
from agents.compliance_auditor import ComplianceAuditor
from agents.ra_monitor import RAMonitor
from agents.audit_engine import AuditEngine

__all__ = [
    "BaseAgent", "TenderDrafter", "VendorScanner", "BidEvaluator",
    "FraudDetector", "FairPriceAI", "ComplianceAuditor",
    "RAMonitor", "AuditEngine",
]

# Agent registry for dynamic invocation
AGENT_REGISTRY = {
    "tender_drafter": TenderDrafter,
    "vendor_scanner": VendorScanner,
    "bid_evaluator": BidEvaluator,
    "fraud_detector": FraudDetector,
    "fair_price_ai": FairPriceAI,
    "compliance_auditor": ComplianceAuditor,
    "ra_monitor": RAMonitor,
    "audit_engine": AuditEngine,
}
