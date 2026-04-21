"""
GeM Procurement System - Seed Data
Creates realistic dummy data for demo and testing purposes.

Contains:
- 3 Officers (procurement_officer, approving_authority, auditor)
- 5 Vendors (mix of low/medium/high/critical risk)
- 4 Tenders (different statuses)
- 8 Bids (some clean, some with fraud flags)
- Sample audit log entries
- Review queue items (simulating scanned documents)

Run: python seed_data.py
"""

import asyncio
import uuid
import hashlib
import json
from datetime import datetime, timezone, timedelta
from decimal import Decimal

from sqlalchemy import text
from database import engine, async_session_factory, Base


async def seed():
    """Populate database with realistic demo data."""

    async with async_session_factory() as db:
        print("🌱 Seeding GeM Procurement System database...")

        # ============================================
        # OFFICERS
        # ============================================
        officer_1_id = uuid.uuid4()
        officer_2_id = uuid.uuid4()
        officer_3_id = uuid.uuid4()

        await db.execute(text("""
            INSERT INTO users (id, employee_id, full_name, email, password_hash, role, department, designation, phone)
            VALUES
            (:id1, 'GOV/OFF/001', 'Rajesh Kumar', 'rajesh.kumar@nic.in', '$2b$12$dummy_hash_1', 'procurement_officer', 'Ministry of Electronics & IT', 'Section Officer', '+91-9876543210'),
            (:id2, 'GOV/OFF/002', 'Smt. Priya Singh', 'priya.singh@nic.in', '$2b$12$dummy_hash_2', 'approving_authority', 'Ministry of Electronics & IT', 'Director', '+91-9876543211'),
            (:id3, 'GOV/AUD/001', 'Anil Sharma', 'anil.sharma@cag.gov.in', '$2b$12$dummy_hash_3', 'auditor', 'CAG Office', 'Sr. Audit Officer', '+91-9876543212')
            ON CONFLICT (employee_id) DO NOTHING
        """), {"id1": officer_1_id, "id2": officer_2_id, "id3": officer_3_id})

        # ============================================
        # VENDORS
        # ============================================
        vendor_ids = [uuid.uuid4() for _ in range(5)]

        vendors_data = [
            {
                "id": vendor_ids[0], "gem_id": "GEM/SELL/001234",
                "name": "TechPro Solutions Pvt Ltd", "contact": "Vikram Mehta",
                "email": "vikram@techpro.in", "phone": "+91-11-23456789",
                "city": "New Delhi", "state": "Delhi", "pincode": "110001",
                "gstin": "07AABCT1234A1Z5", "pan": "AABCT1234A",
                "msme_reg": "UDYAM-DL-01-0005678", "msme_cat": "Small",
                "turnover": json.dumps([
                    {"year": "2024-25", "amount": 85000000},
                    {"year": "2023-24", "amount": 72000000},
                    {"year": "2022-23", "amount": 61000000},
                ]),
                "risk": "low", "risk_score": 15.5, "blacklisted": False,
            },
            {
                "id": vendor_ids[1], "gem_id": "GEM/SELL/005678",
                "name": "ABC Trading Company", "contact": "Mohammad Irfan",
                "email": "sales@abctrading.com", "phone": "+91-22-87654321",
                "city": "Mumbai", "state": "Maharashtra", "pincode": "400001",
                "gstin": "27AABCA5678B1ZP", "pan": "AABCA5678B",
                "msme_reg": "UDYAM-MH-02-0009012", "msme_cat": "Small",
                "turnover": json.dumps([
                    {"year": "2024-25", "amount": 32000000},
                    {"year": "2023-24", "amount": 28000000},
                    {"year": "2022-23", "amount": 25000000},
                ]),
                "risk": "high", "risk_score": 72.3, "blacklisted": False,
            },
            {
                "id": vendor_ids[2], "gem_id": "GEM/SELL/009012",
                "name": "National IT Services Pvt Ltd", "contact": "Deepa Nair",
                "email": "deepa@nationalit.co.in", "phone": "+91-80-11223344",
                "city": "Bengaluru", "state": "Karnataka", "pincode": "560001",
                "gstin": "29AABCN9012C1Z8", "pan": "AABCN9012C",
                "msme_reg": "UDYAM-KA-03-0001234", "msme_cat": "Medium",
                "turnover": json.dumps([
                    {"year": "2024-25", "amount": 150000000},
                    {"year": "2023-24", "amount": 120000000},
                    {"year": "2022-23", "amount": 95000000},
                ]),
                "risk": "low", "risk_score": 12.8, "blacklisted": False,
            },
            {
                "id": vendor_ids[3], "gem_id": "GEM/SELL/003456",
                "name": "Shree Enterprises", "contact": "Ramesh Gupta",
                "email": "ramesh@shreeent.in", "phone": "+91-141-5566778",
                "city": "Jaipur", "state": "Rajasthan", "pincode": "302001",
                "gstin": "08AABCS3456D1Z2", "pan": "AABCS3456D",
                "msme_reg": None, "msme_cat": None,
                "turnover": json.dumps([
                    {"year": "2024-25", "amount": 18000000},
                    {"year": "2023-24", "amount": 45000000},
                    {"year": "2022-23", "amount": 42000000},
                ]),
                "risk": "critical", "risk_score": 88.1, "blacklisted": True,
            },
            {
                "id": vendor_ids[4], "gem_id": "GEM/SELL/007890",
                "name": "Digital India Corporation", "contact": "Anjali Reddy",
                "email": "anjali@digitalindiacorp.com", "phone": "+91-40-9988776",
                "city": "Hyderabad", "state": "Telangana", "pincode": "500001",
                "gstin": "36AABCD7890E1Z6", "pan": "AABCD7890E",
                "msme_reg": "UDYAM-TG-04-0007890", "msme_cat": "Small",
                "turnover": json.dumps([
                    {"year": "2024-25", "amount": 55000000},
                    {"year": "2023-24", "amount": 48000000},
                    {"year": "2022-23", "amount": 40000000},
                ]),
                "risk": "medium", "risk_score": 45.2, "blacklisted": False,
            },
        ]

        for v in vendors_data:
            await db.execute(text("""
                INSERT INTO vendors (id, gem_seller_id, company_name, contact_person, email, phone, city, state, pincode, gstin, pan_number, msme_registration, msme_category, turnover_last_3_years, risk_level, risk_score, is_blacklisted)
                VALUES (:id, :gem_id, :name, :contact, :email, :phone, :city, :state, :pincode, :gstin, :pan, :msme_reg, :msme_cat, :turnover::jsonb, :risk, :risk_score, :blacklisted)
                ON CONFLICT (gem_seller_id) DO NOTHING
            """), v)

        # ============================================
        # TENDERS
        # ============================================
        tender_ids = [uuid.uuid4() for _ in range(4)]
        now = datetime.now(timezone.utc)

        tenders_data = [
            {
                "id": tender_ids[0], "number": "GEM/T/20260420/A3B8C1D2",
                "title": "Supply of 50 Desktop Computers (i7 13th Gen, 16GB RAM, 512GB SSD, 23.8\" Monitor)",
                "description": "Procurement of high-performance desktop computers for the IT wing. Must include 3 years comprehensive warranty and onsite support.",
                "category": "IT Equipment", "sub_category": "Desktop Computers",
                "value": 4500000.00, "quantity": 50, "unit": "Sets",
                "delivery_location": "Ministry of Electronics & IT, Electronics Niketan, New Delhi",
                "delivery_days": 45, "status": "bidding_open",
                "created_by": officer_1_id,
            },
            {
                "id": tender_ids[1], "number": "GEM/T/20260419/E4F5G6H7",
                "title": "Annual Maintenance Contract for CCTV Surveillance System (128 Cameras)",
                "description": "AMC for existing IP-based CCTV system including camera maintenance, NVR servicing, and 24x7 monitoring support.",
                "category": "Security Services", "sub_category": "CCTV AMC",
                "value": 1250000.00, "quantity": 1, "unit": "Contract",
                "delivery_location": "All Government buildings, CGO Complex, New Delhi",
                "delivery_days": 365, "status": "published",
                "created_by": officer_1_id,
            },
            {
                "id": tender_ids[2], "number": "GEM/T/20260418/I8J9K0L1",
                "title": "Office Furniture — 200 Ergonomic Chairs and 100 Modular Workstations",
                "description": "Supply and installation of BIS-certified ergonomic office chairs and modular workstations with cable management.",
                "category": "Furniture", "sub_category": "Office Furniture",
                "value": 8750000.00, "quantity": 300, "unit": "Pieces",
                "delivery_location": "New Administrative Block, Shastri Bhawan, New Delhi",
                "delivery_days": 60, "status": "evaluation",
                "created_by": officer_1_id, 
            },
            {
                "id": tender_ids[3], "number": "GEM/T/20260417/M2N3O4P5",
                "title": "Cloud Hosting Services — 3 Year Contract for MeitY Portal and APIs",
                "description": "Empanelled cloud service provider for hosting government applications. Must comply with MeghRaj Cloud Policy.",
                "category": "IT Services", "sub_category": "Cloud Hosting",
                "value": 12000000.00, "quantity": 1, "unit": "Contract",
                "delivery_location": "NIC Data Centre, CGO Complex, New Delhi",
                "delivery_days": 30, "status": "draft",
                "created_by": officer_1_id,
            },
        ]

        for t in tenders_data:
            await db.execute(text("""
                INSERT INTO tenders (id, tender_number, title, description, category, sub_category, estimated_value, quantity, unit, delivery_location, delivery_days, status, created_by)
                VALUES (:id, :number, :title, :description, :category, :sub_category, :value, :quantity, :unit, :delivery_location, :delivery_days, :status, :created_by)
                ON CONFLICT (tender_number) DO NOTHING
            """), t)

        # ============================================
        # BIDS
        # ============================================
        bid_ids = [uuid.uuid4() for _ in range(8)]

        bids_data = [
            # Bids on Tender 1 (Desktop Computers)
            {"id": bid_ids[0], "number": "GEM/B/20260420/X1Y2Z3A4", "tender": tender_ids[0], "vendor": vendor_ids[0], "amount": 4250000.00, "tech": 85.0, "fin": 92.0, "overall": 88.5, "status": "evaluated", "flags": "[]"},
            {"id": bid_ids[1], "number": "GEM/B/20260420/B5C6D7E8", "tender": tender_ids[0], "vendor": vendor_ids[1], "amount": 3800000.00, "tech": None, "fin": None, "overall": None, "status": "submitted", "flags": json.dumps([{"type": "price_manipulation", "severity": "high", "description": "Bid amount 15.5% below estimated value — potential loss-leader strategy"}, {"type": "cartel", "severity": "medium", "description": "Same registered address as Vendor GEM/SELL/003456"}])},
            {"id": bid_ids[2], "number": "GEM/B/20260420/C9D0E1F2", "tender": tender_ids[0], "vendor": vendor_ids[2], "amount": 4400000.00, "tech": 78.5, "fin": 85.0, "overall": 81.75, "status": "evaluated", "flags": "[]"},
            {"id": bid_ids[3], "number": "GEM/B/20260420/G3H4I5J6", "tender": tender_ids[0], "vendor": vendor_ids[4], "amount": 4100000.00, "tech": None, "fin": None, "overall": None, "status": "submitted", "flags": "[]"},
            # Bids on Tender 2 (CCTV AMC)
            {"id": bid_ids[4], "number": "GEM/B/20260419/K7L8M9N0", "tender": tender_ids[1], "vendor": vendor_ids[2], "amount": 1125000.00, "tech": 78.5, "fin": 88.0, "overall": 83.2, "status": "shortlisted", "flags": "[]"},
            {"id": bid_ids[5], "number": "GEM/B/20260419/O1P2Q3R4", "tender": tender_ids[1], "vendor": vendor_ids[3], "amount": 900000.00, "tech": 45.0, "fin": 95.0, "overall": 70.0, "status": "rejected", "flags": json.dumps([{"type": "bid_rigging", "severity": "critical", "description": "Vendor is blacklisted. Bid submitted from same IP as Vendor GEM/SELL/005678"}, {"type": "document_fraud", "severity": "high", "description": "Experience certificate has identical formatting errors as ABC Trading"}, {"type": "price_manipulation", "severity": "high", "description": "Price 28% below estimate — classic underbidding to win contract"}])},
            # Bids on Tender 3 (Furniture)
            {"id": bid_ids[6], "number": "GEM/B/20260418/S5T6U7V8", "tender": tender_ids[2], "vendor": vendor_ids[0], "amount": 8500000.00, "tech": 90.0, "fin": 82.0, "overall": 86.0, "status": "evaluated", "flags": "[]"},
            {"id": bid_ids[7], "number": "GEM/B/20260418/W9X0Y1Z2", "tender": tender_ids[2], "vendor": vendor_ids[4], "amount": 7900000.00, "tech": 72.0, "fin": 91.0, "overall": 81.5, "status": "evaluated", "flags": "[]"},
        ]

        for b in bids_data:
            await db.execute(text("""
                INSERT INTO bids (id, bid_number, tender_id, vendor_id, bid_amount, technical_score, financial_score, overall_score, status, fraud_flags)
                VALUES (:id, :number, :tender, :vendor, :amount, :tech, :fin, :overall, :status, :flags::jsonb)
                ON CONFLICT (bid_number) DO NOTHING
            """), b)

        # ============================================
        # AUDIT LOG ENTRIES (with checksum chain)
        # ============================================
        prev_checksum = None
        audit_entries = [
            {"action": "create", "resource_type": "tender", "resource_id": tender_ids[0], "actor": "Rajesh Kumar", "role": "procurement_officer", "agent": None, "details": {"tender_number": "GEM/T/20260420/A3B8C1D2", "title": "Supply of Desktop Computers"}},
            {"action": "create", "resource_type": "tender", "resource_id": tender_ids[1], "actor": "Rajesh Kumar", "role": "procurement_officer", "agent": None, "details": {"tender_number": "GEM/T/20260419/E4F5G6H7"}},
            {"action": "evaluate", "resource_type": "vendor", "resource_id": vendor_ids[1], "actor": "AI System", "role": None, "agent": "vendor_scanner", "details": {"risk_level": "high", "risk_score": 72.3, "reasoning": "Turnover declining year over year. Same registered address found with another vendor — possible shell company."}},
            {"action": "create", "resource_type": "bid", "resource_id": bid_ids[0], "actor": "System Import", "role": None, "agent": None, "details": {"bid_number": "GEM/B/20260420/X1Y2Z3A4", "amount": "₹42,50,000"}},
            {"action": "evaluate", "resource_type": "bid", "resource_id": bid_ids[0], "actor": "AI System", "role": None, "agent": "bid_evaluator", "details": {"overall_score": 88.5, "reasoning": "Strong technical compliance (85/100) — meets all mandatory specs. Competitive pricing at 5.5% below estimate. TechPro has excellent GeM rating (4.5/5)."}},
            {"action": "flag", "resource_type": "bid", "resource_id": bid_ids[1], "actor": "AI System", "role": None, "agent": "fraud_detector", "details": {"fraud_risk": "high", "flags": 2, "reasoning": "Bid from ABC Trading flagged: (1) Price is 15.5% below estimate which is abnormally low for this category based on last 12 months of GeM data. (2) Registered at same address as blacklisted vendor Shree Enterprises (Jaipur)."}},
            {"action": "flag", "resource_type": "vendor", "resource_id": vendor_ids[3], "actor": "AI System", "role": None, "agent": "fraud_detector", "details": {"reason": "Vendor blacklisted. Attempted to bid via associated company.", "reasoning": "Shree Enterprises (GEM/SELL/003456) was blacklisted on 2025-11-15 for non-delivery. Their bid on CCTV AMC tender was submitted from IP 103.21.x.x — same IP used by ABC Trading Company in their last 5 bids."}},
            {"action": "approve", "resource_type": "tender", "resource_id": tender_ids[0], "actor": "Smt. Priya Singh", "role": "approving_authority", "agent": None, "details": {"remarks": "Approved. Specifications are comprehensive and budget is within sanctioned limit."}},
            {"action": "system_check", "resource_type": "audit", "resource_id": uuid.uuid4(), "actor": "AI System", "role": None, "agent": "audit_engine", "details": {"verified_entries": 8, "integrity": "intact", "reasoning": "All 8 audit entries verified. SHA-256 checksum chain is intact with no gaps or modifications detected."}},
        ]

        for entry in audit_entries:
            entry_data = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "action": entry["action"],
                "resource_type": entry["resource_type"],
                "resource_id": str(entry["resource_id"]),
                "details": entry["details"],
                "previous_checksum": prev_checksum,
            }
            checksum = hashlib.sha256(
                json.dumps(entry_data, sort_keys=True, default=str).encode()
            ).hexdigest()

            await db.execute(text("""
                INSERT INTO audit_log (event_id, actor_name, actor_role, action, resource_type, resource_id, agent_type, details, checksum, previous_checksum)
                VALUES (:event_id, :actor, :role, :action, :resource_type, :resource_id, :agent, :details::jsonb, :checksum, :prev_checksum)
            """), {
                "event_id": uuid.uuid4(),
                "actor": entry["actor"],
                "role": entry["role"],
                "action": entry["action"],
                "resource_type": entry["resource_type"],
                "resource_id": entry["resource_id"],
                "agent": entry["agent"],
                "details": json.dumps(entry["details"]),
                "checksum": checksum,
                "prev_checksum": prev_checksum,
            })
            prev_checksum = checksum

        # ============================================
        # REVIEW QUEUE (Simulated flagged documents)
        # ============================================
        review_items = [
            {
                "id": uuid.uuid4(),
                "resource_type": "certificate",
                "resource_id": vendor_ids[1],
                "filename": "GSTIN_Certificate_ABCTraders.jpg",
                "path": "/uploads/gstin_abc_traders.jpg",
                "doc_type": "registration",
                "extracted_text": "GSTIN: 07AABCT????1Z?\nLegal Name: ABC Trad...",
                "structured_data": json.dumps({"registration_number": "07AABCT????1Z?", "company": "ABC Trad..."}),
                "confidence": 0.42,
                "reasoning": "Heavy blur on bottom-right. GSTIN partially readable. Expiry date unreadable due to paper fold. Needs officer verification.",
                "quality_issues": json.dumps(["blur", "paper_fold", "partial_crop"]),
                "model": "ollama/llava:13b",
                "agent": "vendor_scanner",
                "priority": "high",
            },
            {
                "id": uuid.uuid4(),
                "resource_type": "financial_statement",
                "resource_id": vendor_ids[2],
                "filename": "TurnoverCertificate_NationalIT.png",
                "path": "/uploads/turnover_nationalit.png",
                "doc_type": "financial_statement",
                "extracted_text": "FY 2024-25: ₹4,87,00,000\nFY 2023-24: ₹3,25,00,000",
                "structured_data": json.dumps({"amounts": ["₹4,87,00,000", "₹3,25,00,000"], "company": "National IT Services Pvt Ltd"}),
                "confidence": 0.55,
                "reasoning": "Turnover value ambiguous — first digit could be '4' or '9' due to low resolution scan. Officer must verify if actual turnover is ₹4.87Cr (below 5Cr requirement) or ₹9.87Cr (above).",
                "quality_issues": json.dumps(["low_resolution"]),
                "model": "gemini/gemini-2.0-flash",
                "agent": "bid_evaluator",
                "priority": "high",
            },
        ]

        for r in review_items:
            await db.execute(text("""
                INSERT INTO review_queue (id, resource_type, resource_id, document_filename, document_path, document_type, ai_extracted_text, ai_structured_data, ai_confidence, ai_reasoning, ai_quality_issues, ai_model_used, source_agent, priority, status)
                VALUES (:id, :resource_type, :resource_id, :filename, :path, :doc_type, :extracted_text, :structured_data::jsonb, :confidence, :reasoning, :quality_issues::jsonb, :model, :agent, :priority, 'pending')
            """), r)

        await db.commit()
        print("✅ Database seeded successfully!")
        print(f"   → {3} Officers")
        print(f"   → {len(vendors_data)} Vendors (incl. 1 blacklisted)")
        print(f"   → {len(tenders_data)} Tenders")
        print(f"   → {len(bids_data)} Bids (incl. fraud flags)")
        print(f"   → {len(audit_entries)} Audit log entries (SHA-256 chained)")
        print(f"   → {len(review_items)} Review queue items")


if __name__ == "__main__":
    asyncio.run(seed())
