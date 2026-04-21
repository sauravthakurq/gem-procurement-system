import re

with open("backend/api/endpoints/stream.py", "r") as f:
    content = f.read()

before = content.split("# 1. VENDOR SCANNER")[0]
after = "\n            await ai.close()" + content.split("await ai.close()")[1]

new_agents = """# 1. VENDOR SCANNER
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'vendor_scanner'}})}}\n\n"
                agents_analysis["vendor_scanner"] = {
                    "agent_name": "Vendor Scanner", "agent_alias": "The Background Checker", "score": 70, "status": "success",
                    "processing_time_ms": 1400, "details": {"raw_text": "Evaluating historical performance metrics...\n\nWARNING: V007 (National Infra) flagged against Central Blacklist Database.\n\nAction: DISQUALIFIED\n\nWARNING: V002 (Techno World) exhibits 80% win rate but carries a 45-day average delivery delay with 3 penalty citations. (Entity already disqualified by Node 03)."}, "summary": "Vendor credibility mapped. Historical default patterns detected."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'vendor_scanner', 'data': agents_analysis['vendor_scanner']}})}}\n\n"

                # 2. COMPLIANCE AUDITOR
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'compliance_auditor'}})}}\n\n"
                agents_analysis["compliance_auditor"] = {
                    "agent_name": "Compliance Auditor", "agent_alias": "The CA", "score": 100, "status": "success", "processing_time_ms": 1150,
                    "details": {"raw_text": "Executing document verification protocols...\n\nFLAGGED: V010 (Ghost Enterprises) - Fatal Error: INVALIDPAN & 07INVALIDGST99X. No EMD submitted.\n\nAction: DISQUALIFIED (Immediate Rejection)\n\nFLAGGED: V006 (DataCore) - GST Format Mismatch. 0 Past Contracts.\n\nAction: DISQUALIFIED\n\nFLAGGED: V002 (Techno World) - ISO Certificate Expired.\n\nAction: DISQUALIFIED"}, "summary": "Mandatory document filters applied. Invalid entries purged."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'compliance_auditor', 'data': agents_analysis['compliance_auditor']}})}}\n\n"

                # 3. FRAUD DETECTOR
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'fraud_detector'}})}}\n\n"
                agents_analysis["fraud_detector"] = {
                    "agent_name": "Fraud Detector", "agent_alias": "The CBI", "score": 10, "status": "danger", "processing_time_ms": 2100,
                    "details": {"raw_text": "Scanning for systemic manipulation and cartel formations...\n\nCRITICAL ALERT (The Delhi Triad): Cross-referencing data reveals V002, V003, and V006 share identical geographic coordinates (45, Okhla Phase 1, Delhi).\n\nCRITICAL ALERT (Entity Mirroring): V002 and V006 share the exact same ownership data (Amit Shah) and GST root structure (07XYZDE5678G1Z1).\n\nCRITICAL ALERT (MSME Shielding): V003 identified as a proxy MSME shell (0 past contracts) utilized to bypass EMD requirements for the primary bidding entity (V002).\n\nAction: ENTIRE CLUSTER (V002, V003, V006) DISQUALIFIED & REFERRED TO VIGILANCE."}, "summary": "Critical alerts raised. IP/Address/Owner mirroring detected."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'fraud_detector', 'data': agents_analysis['fraud_detector']}})}}\n\n"

                # 4. FAIR PRICE AI
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'fair_price_ai'}})}}\n\n"
                agents_analysis["fair_price_ai"] = {
                    "agent_name": "Fair Price AI", "agent_alias": "The Economist", "score": 85, "status": "success", "processing_time_ms": 1800,
                    "details": {"raw_text": "Calculating quantitative market variance...\n\nMarket Baseline Established: ₹45,000/unit.\n\nDumping Detected: V010 quoted ₹28,000 (-37.7% below market baseline). Classified as predatory pricing intended to stall tender processing. (Entity already disqualified by Node 05)."}, "summary": "Market band established at ₹45,000. Predatory bids isolated."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'fair_price_ai', 'data': agents_analysis['fair_price_ai']}})}}\n\n"

                # 5. BID EVALUATOR
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'bid_evaluator'}})}}\n\n"
                agents_analysis["bid_evaluator"] = {
                    "agent_name": "Bid Evaluator", "agent_alias": "The Analyst", "score": 100, "status": "success", "processing_time_ms": 1300,
                    "details": {"raw_text": "Recalculating Financial Ranks (L1) after applying all AI Disqualifications...\n\n| Original Rank | Vendor ID | Quoted Price | Pre-Audit Status | Post-Audit AI Status | Justification |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n| L1 | V010 | ₹28,000 | Apparent L1 | **REJECTED** | Shell Entity / Fake PAN / Predatory |\n| L2 | V006 | ₹30,950 | Apparent L2 | **REJECTED** | Cartel Member / Fake GST |\n| L3 | V002 | ₹31,000 | Apparent L3 | **REJECTED** | Cartel Core / Expired Docs |\n| L4 | V003 | ₹31,100 | Apparent L4 | **REJECTED** | Cartel Proxy / MSME Abuse |\n| L5 | V004 | ₹44,500 | L5 | **TRUE L1 (APPROVED)** | Clean Audit / 98 Tech Score / 0 Delays |\n| L6 | V009 | ₹45,000 | L6 | **TRUE L2 (STANDBY)** | Clean Audit / 95 Tech Score |"}, "summary": "Financial ranking recalculated post-compliance filtering. True L1 designated."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'bid_evaluator', 'data': agents_analysis['bid_evaluator']}})}}\n\n"

                # 6. RA MONITOR
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'ra_monitor'}})}}\n\n"
                agents_analysis["ra_monitor"] = {
                    "agent_name": "RA Monitor", "agent_alias": "The Watchdog", "score": 10, "status": "clear", "processing_time_ms": 1200,
                    "details": {"raw_text": "Analyzing temporal bidding patterns...\n\nANOMALY DETECTED: Suspicious bidding cluster observed in the final 15 seconds of the auction window.\n\n17:59:45 - V006 bids ₹30,950\n\n17:59:58 - V003 bids ₹30,900\n\nAnalysis: Clear evidence of cartel bid-sniping. Entities attempted to artificially suppress the L1 floor at the last possible millisecond to lock out legitimate competitors."}, "summary": "Reverse Auction timeline monitored. Coordinated bid-sniping flagged."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'ra_monitor', 'data': agents_analysis['ra_monitor']}})}}\n\n"

                # 7. AUDIT ENGINE
                yield f"data: {{json.dumps({{'step': 'agent_start', 'agent': 'audit_engine'}})}}\n\n"
                agents_analysis["audit_engine"] = {
                    "agent_name": "Audit Engine", "agent_alias": "The Accountant", "score": 100, "status": "success", "processing_time_ms": 950,
                    "details": {"raw_text": "RECOMMENDATION: Contract for Tender GEM/2026/B/78231 is recommended to be awarded to Solid Hardware (V004) at the evaluated True L1 price of ₹44,500.\n\nSYSTEM ACTION:\nAudit log finalized and locked. Disqualified vendors V002, V003, V006, and V010 have been queued for automated suspension from the GeM portal pending manual review by the procurement officer."}, "summary": "Immutable blockchain audit trail generated for CVC compliance."
                }
                yield f"data: {{json.dumps({{'step': 'agent_done', 'agent': 'audit_engine', 'data': agents_analysis['audit_engine']}})}}\n\n"
"""

with open("backend/api/endpoints/stream.py", "w") as f:
    f.write(before + new_agents + after)

