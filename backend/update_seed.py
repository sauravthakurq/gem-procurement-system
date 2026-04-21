import json
import re

with open("real_seed_data.json") as f:
    data = json.load(f)

with open("seed_data_sqlite.py", "r") as f:
    content = f.read()

# Build vendors data code
vendors_code = "vendors_data = [\n"
for i, v in enumerate(data["vendors"]):
    vendors_code += f'''        {{
            "gem_seller_id": "GEM/SEL/2026/V{i:03d}",
            "company_name": "{v['vendor_name']}",
            "contact_person": "{v['contact_person']}",
            "email": "{v['email']}",
            "phone": "{v['phone']}",
            "city": "Unknown", "state": "Unknown", "pincode": "000000",
            "gstin": "{v['gstin']}", "pan_number": "{v['pan_number']}",
            "risk_level": "{v['risk_level']}", "risk_score": 10.0 if "{v['risk_level']}"=="low" else 85.0,
            "categories": json.dumps(["IT Services", "Hardware"]),
            "turnover_last_3_years": json.dumps(["₹10 Cr", "₹12 Cr", "₹15 Cr"]),
        }},\n'''
vendors_code += "    ]"

# Build tenders data code
tenders_code = "tenders_data = [\n"
for i, t in enumerate(data["tenders"]):
    tenders_code += f'''        {{
            "tender_number": "{t['tender_no']}",
            "title": "{t['title']}",
            "description": "{t['description']} ({t['department_name']})",
            "category": "IT Equipment",
            "sub_category": "Hardware/Software",
            "estimated_value": {t['estimated_value']},
            "quantity": 100,
            "unit": "nos",
            "delivery_location": "{t['ministry_name']} HQ",
            "delivery_days": 45,
            "status": "bidding_open" if {i} < 2 else "{t['status']}",
        }},\n'''
tenders_code += "    ]"

# Let's replace the arrays
content = re.sub(r'vendors_data = \[\s*\{.*?\}\s*\]', vendors_code, content, flags=re.DOTALL)
content = re.sub(r'tenders_data = \[\s*\{.*?\}\s*\]', tenders_code, content, flags=re.DOTALL)

with open("seed_data_sqlite.py", "w") as f:
    f.write(content)

