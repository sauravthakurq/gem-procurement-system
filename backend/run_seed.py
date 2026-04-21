import asyncio
import uuid
import json
from datetime import datetime
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from models.user import User
from models.tender import Tender
from models.vendor import Vendor
from models.bid import Bid
from models.audit import AuditLog

engine = create_async_engine("sqlite+aiosqlite:///gem_procurement.db", echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def seed():
    with open("real_seed_data.json") as f:
        data = json.load(f)
    
    async with async_session() as session:
        now = datetime.utcnow().isoformat()
        
        # Super Admin User
        admin_id = str(uuid.uuid4())
        admin = User(
            id=admin_id, employee_id="GOV/PO/2026/001", full_name="Saurav Thakur",
            email="saurav.thakur@gem.gov.in", password_hash="hashed_pw", role="procurement_officer",
            department="DGS&D", designation="Director", is_active=True, created_at=now, updated_at=now
        )
        session.add(admin)

        vendors = []
        vendor_ids = []
        for i, v_data in enumerate(data["vendors"]):
            v_id = str(uuid.uuid4())
            vendor_ids.append(v_id)
            v = Vendor(
                id=v_id, gem_seller_id=f"GEM/SEL/2026/V{i:03d}",
                company_name=v_data["vendor_name"], contact_person=v_data["contact_person"],
                email=v_data["email"], phone=v_data["phone"],
                address=v_data["address"], city="Unknown", state="Unknown", pincode="400000",
                gstin=v_data["gstin"], pan_number=v_data["pan_number"],
                turnover_last_3_years=json.dumps(["₹10 Cr", "₹12 Cr", "₹15 Cr"]),
                categories=json.dumps(["IT Services"]),
                risk_level=v_data["risk_level"], risk_score=10.0 if v_data["risk_level"]=="low" else 85.0,
                background_check=json.dumps({"mca_status":"Active", "epfo_status":"Compliant"}),
                is_blacklisted=(v_data["risk_level"]=="critical"),
                created_at=now, updated_at=now
            )
            vendors.append(v)
            session.add(v)
            
        tenders = []
        tender_ids = []
        for i, t_data in enumerate(data["tenders"]):
            t_id = str(uuid.uuid4())
            tender_ids.append(t_id)
            t = Tender(
                id=t_id, tender_number=t_data["tender_no"],
                title=t_data["title"], description=t_data["description"] + f" ({t_data['department_name']})",
                category="IT Services", estimated_value=float(t_data["estimated_value"]),
                currency="INR", quantity=1, unit="Lot",
                specifications=json.dumps({"requirements": "High performance computing"}),
                status=t_data["status"], created_by=admin_id,
                ai_draft_data=json.dumps({"confidence": 0.95, "flags": []}),
                compliance_score=95.0, created_at=now, updated_at=now
            )
            tenders.append(t)
            session.add(t)

        # Let's create some real Bids mapping the vendors to the tenders
        for t_idx, tender in enumerate([tenders[0], tenders[1], tenders[2]]):
            for v_idx in range(len(vendors)):
                amount = tender.estimated_value - (v_idx * 10000.0)
                b_id = str(uuid.uuid4())
                session.add(Bid(
                    id=b_id, bid_number=f"BID/{tender.tender_number.split('/')[-1]}/{v_idx+1}",
                    tender_id=tender.id, vendor_id=vendors[v_idx].id,
                    bid_amount=amount, currency="INR",
                    technical_score=float(80 + v_idx*2), financial_score=float(90 - v_idx),
                    documents=json.dumps(["technical.pdf", "financial.pdf"]),
                    evaluation_data=json.dumps({"comments": "Valid bid"}),
                    fraud_flags=json.dumps([]), price_analysis=json.dumps({"variance": "Acceptable"}),
                    status="under_review", created_at=now, updated_at=now
                ))

        # Add Audit Logs
        session.add(AuditLog(
            id=1001, event_id=str(uuid.uuid4()), timestamp=now, action="CREATE_TENDER",
            resource_type="tender", resource_id=tender_ids[0], agent_type="tender_drafter",
            details="Created initial draft from PDF", checksum="ABCdef123==", created_at=now
        ))
        session.add(AuditLog(
            id=1002, event_id=str(uuid.uuid4()), timestamp=now, action="SCAN_VENDOR",
            resource_type="vendor", resource_id=vendor_ids[0], agent_type="vendor_scanner",
            details="Scanned vendor profile for Tata Consultancy Services Limited. Risk: Low.", checksum="DEFdef123==", created_at=now
        ))

        await session.commit()
        print("REAL DATA SEEDED SUCCESSFULLY")

asyncio.run(seed())
