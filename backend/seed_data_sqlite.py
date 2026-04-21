"""
GeM Procurement System - SQLite Seed Data
Populates the database with realistic sample procurement data for standalone mode.
"""

import uuid
import hashlib
import json
from datetime import datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession


async def seed_sqlite_data(db: AsyncSession):
    """Seed all tables with realistic Indian government procurement data."""
    from models.user import User
    from models.tender import Tender
    from models.vendor import Vendor
    from models.bid import Bid
    from models.audit import AuditLog

    now = datetime.utcnow().isoformat()

    # --- Users ---
    users = [
        User(
            id=str(uuid.uuid4()),
            employee_id="GOV/PO/2024/001",
            full_name="Rajesh Kumar Sharma",
            email="rajesh.sharma@gov.in",
            password_hash="$2b$12$placeholder_hash",
            role="procurement_officer",
            department="Ministry of Electronics & IT",
            designation="Senior Procurement Officer",
            phone="+91-9876543210",
            created_at=now, updated_at=now,
        ),
        User(
            id=str(uuid.uuid4()),
            employee_id="GOV/AA/2024/002",
            full_name="Smt. Priya Singh",
            email="priya.singh@gov.in",
            password_hash="$2b$12$placeholder_hash",
            role="approving_authority",
            department="Ministry of Finance",
            designation="Joint Secretary",
            phone="+91-9876543211",
            created_at=now, updated_at=now,
        ),
        User(
            id=str(uuid.uuid4()),
            employee_id="GOV/AU/2024/003",
            full_name="Dr. Amit Verma",
            email="amit.verma@gov.in",
            password_hash="$2b$12$placeholder_hash",
            role="auditor",
            department="CAG Office",
            designation="Deputy Auditor General",
            phone="+91-9876543212",
            created_at=now, updated_at=now,
        ),
    ]
    for u in users:
        db.add(u)
    await db.flush()

    # --- Vendors ---
    vendors_data = [
        {
            "gem_seller_id": "GEM/SEL/2024/HP001",
            "company_name": "HP India Sales Pvt. Ltd.",
            "contact_person": "Vikram Mehta",
            "email": "vikram.mehta@hp.com",
            "phone": "+91-11-41505000",
            "city": "Gurugram", "state": "Haryana", "pincode": "122002",
            "gstin": "06AABCH1234P1Z5", "pan_number": "AABCH1234P",
            "risk_level": "low", "risk_score": 15.5,
            "categories": json.dumps(["IT Equipment", "Laptops", "Printers"]),
            "turnover_last_3_years": json.dumps(["₹5,200 Cr", "₹5,800 Cr", "₹6,100 Cr"]),
        },
        {
            "gem_seller_id": "GEM/SEL/2024/DEL002",
            "company_name": "Dell Technologies India",
            "contact_person": "Anita Desai",
            "email": "anita.desai@dell.com",
            "phone": "+91-80-25353535",
            "city": "Bengaluru", "state": "Karnataka", "pincode": "560048",
            "gstin": "29AABCD5678Q1Z8", "pan_number": "AABCD5678Q",
            "risk_level": "low", "risk_score": 12.3,
            "categories": json.dumps(["Servers", "Workstations", "Storage"]),
            "turnover_last_3_years": json.dumps(["₹8,500 Cr", "₹9,200 Cr", "₹10,100 Cr"]),
        },
        {
            "gem_seller_id": "GEM/SEL/2024/ABC003",
            "company_name": "ABC Traders & Associates",
            "contact_person": "Suresh Gupta",
            "email": "suresh@abctraders.in",
            "phone": "+91-22-23456789",
            "city": "Mumbai", "state": "Maharashtra", "pincode": "400001",
            "gstin": "27AABCA9876R1Z2", "pan_number": "AABCA9876R",
            "risk_level": "high", "risk_score": 72.5,
            "categories": json.dumps(["Office Supplies", "Furniture"]),
            "turnover_last_3_years": json.dumps(["₹12 Cr", "₹8 Cr", "₹15 Cr"]),
        },
        {
            "gem_seller_id": "GEM/SEL/2024/TCS004",
            "company_name": "TCS (Tata Consultancy Services)",
            "contact_person": "Meera Joshi",
            "email": "meera.joshi@tcs.com",
            "phone": "+91-22-67789999",
            "city": "Mumbai", "state": "Maharashtra", "pincode": "400093",
            "gstin": "27AABCT1234S1Z3", "pan_number": "AABCT1234S",
            "risk_level": "low", "risk_score": 8.2,
            "categories": json.dumps(["Software Services", "Cloud Computing", "IT Consulting"]),
            "turnover_last_3_years": json.dumps(["₹1,91,754 Cr", "₹2,09,893 Cr", "₹2,25,458 Cr"]),
        },
        {
            "gem_seller_id": "GEM/SEL/2024/XYZ005",
            "company_name": "XYZ Electronics Pvt Ltd",
            "contact_person": "Ravi Patel",
            "email": "ravi@xyzelectronics.com",
            "phone": "+91-79-12345678",
            "city": "Ahmedabad", "state": "Gujarat", "pincode": "380015",
            "gstin": "24AABCX7890T1Z1", "pan_number": "AABCX7890T",
            "risk_level": "medium", "risk_score": 45.0,
            "categories": json.dumps(["CCTV", "Networking Equipment", "Security Systems"]),
            "turnover_last_3_years": json.dumps(["₹45 Cr", "₹52 Cr", "₹48 Cr"]),
        },
    ]

    vendor_ids = []
    for vd in vendors_data:
        vid = str(uuid.uuid4())
        vendor_ids.append(vid)
        v = Vendor(id=vid, created_at=now, updated_at=now, **vd)
        db.add(v)
    await db.flush()

    # --- Tenders ---
    tenders_data = [
        {
            "tender_number": "GEM/T/20260420/A3B8C1D2",
            "title": "Supply of 500 HP ProBook 450 G10 Laptops for MeitY",
            "description": "Procurement of 500 enterprise-grade laptops with Intel i7, 16GB RAM, 512GB SSD for Ministry of Electronics & IT offices across India.",
            "category": "IT Equipment",
            "sub_category": "Laptops",
            "estimated_value": 32500000.00,
            "quantity": 500,
            "unit": "nos",
            "delivery_location": "MeitY HQ, Electronics Niketan, New Delhi",
            "delivery_days": 45,
            "status": "bidding_open",
        },
        {
            "tender_number": "GEM/T/20260418/E4F5G6H7",
            "title": "Annual Maintenance Contract for Dell PowerEdge Servers",
            "description": "Comprehensive AMC for 200 Dell PowerEdge R750 servers deployed across 15 NIC data centers.",
            "category": "IT Services",
            "sub_category": "Server Maintenance",
            "estimated_value": 18000000.00,
            "quantity": 200,
            "unit": "servers",
            "delivery_location": "NIC Data Centres (Pan-India)",
            "delivery_days": 30,
            "status": "evaluation",
        },
        {
            "tender_number": "GEM/T/20260415/I8J9K0L1",
            "title": "Office Furniture for New UIDAI Regional Office",
            "description": "Supply and installation of modular workstations, ergonomic chairs, and conference room furniture.",
            "category": "Furniture",
            "sub_category": "Office Furniture",
            "estimated_value": 8500000.00,
            "quantity": 150,
            "unit": "sets",
            "delivery_location": "UIDAI Regional Office, Chandigarh",
            "delivery_days": 60,
            "status": "published",
        },
        {
            "tender_number": "GEM/T/20260412/M2N3O4P5",
            "title": "CCTV Surveillance System for Railway Stations",
            "description": "Supply, installation & commissioning of 1000 IP CCTV cameras with NVR and analytics at 25 railway stations.",
            "category": "Security Equipment",
            "sub_category": "CCTV Systems",
            "estimated_value": 45000000.00,
            "quantity": 1000,
            "unit": "cameras",
            "delivery_location": "25 Railway Stations (Northern Zone)",
            "delivery_days": 90,
            "status": "draft",
        },
        {
            "tender_number": "GEM/T/20260410/Q6R7S8T9",
            "title": "Cloud Infrastructure Services for DigiLocker",
            "description": "3-year cloud hosting contract for DigiLocker platform with 99.99% uptime SLA.",
            "category": "Cloud Services",
            "sub_category": "IaaS/PaaS",
            "estimated_value": 120000000.00,
            "quantity": 1,
            "unit": "contract",
            "delivery_location": "Primary DC: Noida, DR: Hyderabad",
            "delivery_days": 30,
            "status": "bidding_open",
        },
    ]

    tender_ids = []
    for i, td in enumerate(tenders_data):
        tid = str(uuid.uuid4())
        tender_ids.append(tid)
        days_ago = (len(tenders_data) - i) * 3
        created = (datetime.utcnow() - timedelta(days=days_ago)).isoformat()
        t = Tender(
            id=tid, created_by=users[0].id,
            created_at=created, updated_at=created,
            specifications=json.dumps({}), ai_draft_data=json.dumps({}),
            **td,
        )
        db.add(t)
    await db.flush()

    # --- Bids ---
    bids_data = [
        # Bids for Laptop tender
        {
            "bid_number": "GEM/B/20260420/BID001",
            "tender_id": tender_ids[0], "vendor_id": vendor_ids[0],
            "bid_amount": 31250000.00, "unit_price": 62500.00,
            "delivery_days": 40, "warranty_months": 36,
            "technical_score": 87.5, "financial_score": 92.0, "overall_score": 89.3,
            "status": "submitted",
        },
        {
            "bid_number": "GEM/B/20260420/BID002",
            "tender_id": tender_ids[0], "vendor_id": vendor_ids[1],
            "bid_amount": 33000000.00, "unit_price": 66000.00,
            "delivery_days": 35, "warranty_months": 36,
            "technical_score": 91.0, "financial_score": 85.0, "overall_score": 88.6,
            "status": "submitted",
        },
        {
            "bid_number": "GEM/B/20260420/BID003",
            "tender_id": tender_ids[0], "vendor_id": vendor_ids[2],
            "bid_amount": 28500000.00, "unit_price": 57000.00,
            "delivery_days": 60, "warranty_months": 12,
            "technical_score": 55.0, "financial_score": 98.0, "overall_score": 72.2,
            "status": "submitted",
            "fraud_flags": json.dumps(["Abnormally low price", "Short warranty vs specs"]),
        },
        # Bids for Server AMC tender
        {
            "bid_number": "GEM/B/20260418/BID004",
            "tender_id": tender_ids[1], "vendor_id": vendor_ids[1],
            "bid_amount": 16500000.00, "unit_price": 82500.00,
            "delivery_days": 25, "warranty_months": 12,
            "technical_score": 93.5, "financial_score": 91.0, "overall_score": 92.5,
            "status": "evaluated",
        },
        {
            "bid_number": "GEM/B/20260418/BID005",
            "tender_id": tender_ids[1], "vendor_id": vendor_ids[3],
            "bid_amount": 17200000.00, "unit_price": 86000.00,
            "delivery_days": 28, "warranty_months": 12,
            "technical_score": 95.0, "financial_score": 88.5, "overall_score": 92.1,
            "status": "evaluated",
        },
    ]

    for bd in bids_data:
        bid = Bid(
            id=str(uuid.uuid4()),
            documents=json.dumps([]),
            evaluation_data=json.dumps({}),
            fraud_flags=bd.pop("fraud_flags", json.dumps([])),
            price_analysis=json.dumps({}),
            created_at=now, updated_at=now,
            **bd,
        )
        db.add(bid)
    await db.flush()

    # --- Audit Log ---
    prev_checksum = None
    audit_entries = [
        ("create", "tender", tender_ids[0], "Rajesh Kumar Sharma", "Tender for 500 HP Laptops created"),
        ("create", "tender", tender_ids[1], "Rajesh Kumar Sharma", "Server AMC tender created"),
        ("evaluate", "bid", tender_ids[0], "AI - The Analyst", "Bid BID001 evaluated (Score: 89.3)"),
        ("flag", "vendor", vendor_ids[2], "AI - The CBI", "ABC Traders flagged for abnormally low pricing"),
        ("approve", "tender", tender_ids[2], "Smt. Priya Singh", "Office Furniture tender approved"),
        ("system_check", "audit", str(uuid.uuid4()), "AI - The Accountant", "Audit chain integrity verified ✅"),
        ("evaluate", "vendor", vendor_ids[0], "AI - The Background Checker", "HP India risk level: LOW (Score: 15.5)"),
        ("create", "tender", tender_ids[4], "Rajesh Kumar Sharma", "Cloud Infrastructure tender created"),
    ]

    for i, (action, res_type, res_id, actor, detail) in enumerate(audit_entries):
        entry_data = {
            "timestamp": (datetime.utcnow() - timedelta(minutes=len(audit_entries) - i)).isoformat(),
            "actor_id": None, "action": action, "resource_type": res_type,
            "resource_id": res_id, "details": {"message": detail},
            "previous_checksum": prev_checksum,
        }
        checksum = hashlib.sha256(
            json.dumps(entry_data, sort_keys=True, default=str).encode()
        ).hexdigest()

        audit = AuditLog(
            id=i + 1,
            event_id=str(uuid.uuid4()),
            actor_name=actor,
            action=action,
            resource_type=res_type,
            resource_id=res_id,
            details=json.dumps({"message": detail}),
            checksum=checksum,
            previous_checksum=prev_checksum,
            timestamp=(datetime.utcnow() - timedelta(minutes=len(audit_entries) - i)).isoformat(),
            created_at=now,
        )
        db.add(audit)
        prev_checksum = checksum

    await db.flush()
