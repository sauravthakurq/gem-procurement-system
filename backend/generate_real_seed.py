import os
import json
import httpx

GROQ_KEY = ""
MODEL = "llama-3.1-8b-instant"

prompt = """
Generate a JSON output of EXTREMELY REALISTIC Indian Government Procurement Data for a system called GeM (Government e-Marketplace).
Do NOT use ANY placeholder names like "Vendor 1", "ABC Corp", "John Doe". Use real-sounding Indian government ministries, real IT/Infrastructure companies (e.g. TCS, Wipro, L&T, Dell India, Cisco, Reliance), real Indian addresses, real GSTIN formats (e.g. 07AAAAA0000A1Z5), and real PAN numbers.

Return exactly this JSON structure:
{
  "tenders": [
    {
      "tender_no": "GEM/2026/B/...",
      "title": "Procurement of ...",
      "description": "...",
      "ministry_name": "...",
      "department_name": "...",
      "estimated_value": 5000000.0,
      "status": "bidding_open" // or 'evaluation', 'published'
    } 
    // generate 10 unique tenders
  ],
  "vendors": [
    {
      "vendor_name": "...",
      "gstin": "...",
      "pan_number": "...",
      "contact_person": "...",
      "email": "...",
      "phone": "...",
      "address": "...",
      "risk_level": "low" // or 'medium', 'high', 'critical'
    }
    // generate 15 unique vendors
  ]
}
Make sure it's valid JSON only. Nothing else. No markdown block.
"""

resp = httpx.post(
    "https://api.groq.com/openai/v1/chat/completions",
    headers={"Authorization": f"Bearer {GROQ_KEY}"},
    json={
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.7,
        "response_format": {"type": "json_object"}
    },
    timeout=60
)

print(resp.text)
with open("real_seed_data.json", "w") as f:
    f.write(resp.json()["choices"][0]["message"]["content"])
