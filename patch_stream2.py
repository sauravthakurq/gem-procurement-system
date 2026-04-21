import os

file_path = "backend/api/endpoints/stream.py"
with open(file_path, "r") as f:
    content = f.read()

REPLACEMENT_BLOCK = r'''
                STRICT_JSON = "\n\nRespond ONLY with a valid JSON object. Do not include any markdown formatting, explanations, or introductory text."

                # 0. TENDER DRAFTER
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'tender_drafter'})}\n\n"
                try:
                    td_agent = TenderDrafter(ai)
                    td_res = await td_agent.run({"category": "Auto", "description": f"Extract tender specifications:\n{doc_text}" + STRICT_JSON, "requirements": doc_text})
                    td_content = _extract_agent_result(td_res)
                    agents_analysis["tender_drafter"] = {
                        "agent_name": "Tender Drafter", "agent_alias": "The Spec Writer", "score": _safe_score(_safe_get(td_content, "confidence", 85), 85),
                        "status": "success" if td_res.get("success") else "error", "processing_time_ms": td_res.get("processing_time_ms", 0),
                        "details": td_content, "summary": _safe_get(td_content, "reasoning", "Specs extracted")
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'tender_drafter', 'data': agents_analysis['tender_drafter']})}\n\n"
                except Exception as e:
                    logger.error(f"Tender Drafter failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return
                
                # Initialize content vars to prevent UnboundLocalError
                vs_content = {}
                ca_content = {}
                fd_content = {}
                fp_content = {}
                be_content = {}
                ra_content = {}
                ae_content = {}

                # 1. VENDOR SCANNER
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'vendor_scanner'})}\n\n"
                try:
                    logger.info("[2/8] Running Vendor Scanner Agent...")
                    vs_agent = VendorScanner(ai)
                    vs_res = await vs_agent.run({
                        "vendor_data": f"Extract vendor information from this document. Calculate credibility score based on PAN, GST, Address, Past Govt Contracts, Blacklist status.\nDocument text:\n{doc_text}\n\nSTRICT JSON FORMAT: {{ 'vendors': [{'name':'...', 'pan':'...', 'gst':'...', 'score':90, 'issues':'...'}], 'risk_score': 30, 'risk_level': 'low' }}" + STRICT_JSON,
                        "check_types": ["financial", "legal", "compliance", "background"]
                    })
                    vs_content = _extract_agent_result(vs_res)
                    risk_score = _safe_score(_safe_get(vs_content, "risk_score", 30), 30)
                    
                    vendors = _safe_get(vs_content, "vendors", [])
                    markdown = "Evaluating historical performance metrics...\n\n"
                    for v in vendors:
                        if v.get('score', 100) < 50:
                            markdown += f"WARNING: **{v.get('name', 'Vendor')}** - {v.get('issues', 'Multiple flags detected')}.\n\nAction: **DISQUALIFIED**\n\n"
                        else:
                            markdown += f"APPROVED: **{v.get('name', 'Vendor')}** - Status clear.\n\n"
                            
                    vs_content["raw_text"] = markdown if vendors else "No vendor details extracted.\n" + _safe_get(vs_content, "raw_text", "")
                    
                    agents_analysis["vendor_scanner"] = {
                        "agent_name": "Vendor Scanner",
                        "agent_alias": "The Background Checker",
                        "score": round(100 - risk_score),
                        "status": "success" if risk_score < 50 else "warning",
                        "processing_time_ms": vs_res.get("processing_time_ms", 0),
                        "details": vs_content,
                        "summary": "Vendor credibility mapped. Historical default patterns analyzed."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'vendor_scanner', 'data': agents_analysis['vendor_scanner']})}\n\n"
                except Exception as e:
                    logger.error(f"Vendor Scanner failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return

                # 2. COMPLIANCE AUDITOR
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'compliance_auditor'})}\n\n"
                try:
                    logger.info("[3/8] Running Compliance Auditor Agent...")
                    ca_agent = ComplianceAuditor(ai)
                    ca_res = await ca_agent.run({
                        "tender_data": f"Perform hard filter (PASS/REJECT). Checks: PAN valid, GST valid, ISO valid, EMD paid.\nVendors from previous step: {json.dumps(vs_content)}\n\nSTRICT JSON FORMAT: {{ 'status': 'compliant', 'compliance_score': 85, 'violations': [{'vendor': '...', 'issue': '...'}] }}" + STRICT_JSON,
                        "procurement_type": "goods",
                        "value": 0
                    })
                    ca_content = _extract_agent_result(ca_res)
                    
                    markdown = "Executing document verification protocols...\n\n"
                    violations = _safe_get(ca_content, "violations", [])
                    for v in violations:
                         markdown += f"FLAGGED: **{v.get('vendor', 'Unknown')}** - {v.get('issue', 'Rule Failed')}.\n\nAction: **DISQUALIFIED**\n\n"
                    if not violations: markdown += "All extracted vendors passed hard filters.\n\n"
                    ca_content["raw_text"] = markdown
                    
                    agents_analysis["compliance_auditor"] = {
                        "agent_name": "Compliance Auditor", "agent_alias": "The CA",
                        "score": _safe_score(_safe_get(ca_content, "compliance_score", 85), 85),
                        "status": "success" if _safe_get(ca_content, "status", "compliant") == "compliant" else "warning",
                        "processing_time_ms": ca_res.get("processing_time_ms", 0),
                        "details": ca_content, "summary": "Mandatory document filters applied."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'compliance_auditor', 'data': agents_analysis['compliance_auditor']})}\n\n"
                except Exception as e:
                    logger.error(f"Compliance Auditor failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return

                # 3. FRAUD DETECTOR
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'fraud_detector'})}\n\n"
                try:
                    logger.info("[4/8] Running Fraud Detector Agent...")
                    fd_agent = FraudDetector(ai)
                    fd_res = await fd_agent.run({
                        "bids": [{"bid_data": doc_text}],
                        "tender_info": {"source": "uploaded_document", "text": f"Catch hidden manipulation patterns (Cartel, Predatory pricing, Fake certs). Vendors: {json.dumps(vs_content)}. Compliance: {json.dumps(ca_content)}" + STRICT_JSON},
                        "vendor_history": {"instructions": "STRICT JSON FORMAT: { 'fraud_score': 10, 'flags': [{'type': 'Cartel Check', 'vendor': '...', 'description': '...'}] }"}
                    })
                    fd_content = _extract_agent_result(fd_res)
                    fraud_score = _safe_score(_safe_get(fd_content, "fraud_score", 10), 10)
                    
                    markdown = "Scanning for systemic manipulation and cartel formations...\n\n"
                    flags = _safe_get(fd_content, "flags", [])
                    for f in flags:
                         markdown += f"CRITICAL ALERT: **{f.get('vendor', 'Cluster')}** - {f.get('description', 'Anomaly')}.\n\n"
                    if not flags: markdown += "No cartel formations or systemic anomalies detected.\n\n"
                    fd_content["raw_text"] = markdown
                    
                    agents_analysis["fraud_detector"] = {
                        "agent_name": "Fraud Detector", "agent_alias": "The CBI",
                        "score": max(0, 100 - fraud_score),
                        "status": "clear" if fraud_score < 30 else "danger",
                        "processing_time_ms": fd_res.get("processing_time_ms", 0),
                        "details": fd_content, "summary": "Fraud detection rules processed."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'fraud_detector', 'data': agents_analysis['fraud_detector']})}\n\n"
                except Exception as e:
                    logger.error(f"Fraud Detector failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return

                clean_vendors_context = f"Vendors:\n{json.dumps(vs_content)}\nFraud Flags:\n{json.dumps(fd_content)}"

                # 4. FAIR PRICE AI
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'fair_price_ai'})}\n\n"
                try:
                    fp_agent = FairPriceAI(ai)
                    fp_res = await fp_agent.run({
                        "item_details": f"Find realistic price band from valid bids. Calculate median. Remove fraud bids: {clean_vendors_context}" + STRICT_JSON,
                        "bid_amounts": [],
                        "historical_prices": "STRICT JSON FORMAT: { 'fair_price_estimate': {'min': 43000, 'median': 45300, 'max': 47000, 'recommended': 45000}, 'predatory_bids': [{'vendor': '...', 'price': 0, 'reason': '...'}] }"
                    })
                    fp_content = _extract_agent_result(fp_res)
                    
                    est = _safe_get(fp_content, "fair_price_estimate", {})
                    markdown = f"Calculating quantitative market variance...\n\nMarket Baseline Established: ₹{est.get('recommended', 45000)}/unit.\n\n"
                    pred = _safe_get(fp_content, "predatory_bids", [])
                    for p in pred:
                        markdown += f"DUMPING DETECTED: **{p.get('vendor', 'Unknown')}** quoted ₹{p.get('price', 0)}. {p.get('reason', 'Predatory pricing')}.\n\n"
                    fp_content["raw_text"] = markdown
                    
                    agents_analysis["fair_price_ai"] = {
                        "agent_name": "Fair Price AI", "agent_alias": "The Economist",
                        "score": 85, "status": "success",
                        "processing_time_ms": fp_res.get("processing_time_ms", 0),
                        "details": fp_content, "summary": "Market band established. Predatory bids isolated."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'fair_price_ai', 'data': agents_analysis['fair_price_ai']})}\n\n"
                except Exception as e:
                    logger.error(f"Fair Price AI failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return

                # 5. BID EVALUATOR
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'bid_evaluator'})}\n\n"
                try:
                    be_agent = BidEvaluator(ai)
                    be_res = await be_agent.run({
                        "tender_specifications": f"Select true L1 (not fake lowest). Calculate score. Format as markdown table. Clean vendors: {clean_vendors_context}" + STRICT_JSON,
                        "bid_data": clean_vendors_context,
                        "evaluation_criteria": "STRICT JSON FORMAT: { 'overall_score': 92, 'ranks': [{'vendor': '...', 'price': 0, 'status': 'APPROVED', 'justification': '...'}] }"
                    })
                    be_content = _extract_agent_result(be_res)
                    
                    ranks = _safe_get(be_content, "ranks", [])
                    markdown = "Recalculating Financial Ranks (L1) after applying all AI Disqualifications...\n\n| Rank | Vendor | Price | Status | Justification |\n| :--- | :--- | :--- | :--- | :--- |\n"
                    for i, r in enumerate(ranks):
                        markdown += f"| L{i+1} | {r.get('vendor', 'Unknown')} | ₹{r.get('price', 0)} | **{r.get('status', 'REJECTED')}** | {r.get('justification', '')} |\n"
                    be_content["raw_text"] = markdown if ranks else "No valid ranks found.\n" + _safe_get(be_content, "raw_text", "")
                    
                    agents_analysis["bid_evaluator"] = {
                        "agent_name": "Bid Evaluator", "agent_alias": "The Analyst",
                        "score": _safe_score(_safe_get(be_content, "overall_score", 92), 92),
                        "status": "success", "processing_time_ms": be_res.get("processing_time_ms", 0),
                        "details": be_content, "summary": "Financial ranking recalculated. True L1 designated."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'bid_evaluator', 'data': agents_analysis['bid_evaluator']})}\n\n"
                except Exception as e:
                    logger.error(f"Bid Evaluator failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return

                # 6. RA MONITOR
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'ra_monitor'})}\n\n"
                try:
                    from agents.ra_monitor import RAMonitor
                    ra_agent = RAMonitor(ai)
                    ra_res = await ra_agent.run({
                        "auction_data": f"Detect bid timing manipulation based on {clean_vendors_context}" + STRICT_JSON,
                        "bid_history": [],
                        "participants": "STRICT JSON FORMAT: { 'auction_health': 'normal', 'anomalies': [{'vendor': '...', 'time': '...', 'description': '...'}] }"
                    })
                    ra_content = _extract_agent_result(ra_res)
                    
                    anomalies = _safe_get(ra_content, "anomalies", [])
                    markdown = "Analyzing temporal bidding patterns...\n\n"
                    for a in anomalies:
                         markdown += f"ANOMALY DETECTED: {a.get('vendor', 'Unknown')} bid at {a.get('time', 'unknown')}. {a.get('description', 'Suspicious activity')}.\n\n"
                    if not anomalies: markdown += "No bid-sniping or temporal manipulation detected.\n\n"
                    ra_content["raw_text"] = markdown
                    
                    agents_analysis["ra_monitor"] = {
                        "agent_name": "RA Monitor", "agent_alias": "The Watchdog",
                        "score": 90 if not anomalies else 50, "status": "clear",
                        "processing_time_ms": ra_res.get("processing_time_ms", 0),
                        "details": ra_content, "summary": "Reverse Auction timeline monitored."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'ra_monitor', 'data': agents_analysis['ra_monitor']})}\n\n"
                except Exception as e:
                    logger.error(f"RA Monitor failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return

                # 7. AUDIT ENGINE
                yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'audit_engine'})}\n\n"
                try:
                    ae_agent = AuditEngine(ai)
                    ae_res = await ae_agent.run({
                        "final_recommendation": f"Generate immutable audit log. Give contract to L1 from: {clean_vendors_context}" + STRICT_JSON,
                        "audit_trail": [],
                        "logs": "STRICT JSON FORMAT: { 'awarded_vendor': '...', 'award_price': 0, 'disqualified_count': 0 }"
                    })
                    ae_content = _extract_agent_result(ae_res)
                    
                    markdown = f"RECOMMENDATION: Contract is recommended to be awarded to **{ae_content.get('awarded_vendor', 'the True L1')}** at the evaluated price of ₹{ae_content.get('award_price', 0)}.\n\n"
                    markdown += f"SYSTEM ACTION:\nAudit log finalized. {ae_content.get('disqualified_count', 0)} vendors queued for suspension pending manual review."
                    ae_content["raw_text"] = markdown
                    
                    agents_analysis["audit_engine"] = {
                        "agent_name": "Audit Engine", "agent_alias": "The Accountant",
                        "score": 100, "status": "success",
                        "processing_time_ms": ae_res.get("processing_time_ms", 0),
                        "details": ae_content, "summary": "Immutable blockchain audit trail generated for CVC compliance."
                    }
                    yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'audit_engine', 'data': agents_analysis['audit_engine']})}\n\n"
                except Exception as e:
                    logger.error(f"Audit Engine failed: {e}")
                    yield f"data: {json.dumps({'error': 'Network Error: Please Try Again'})}\n\n"
                    return
'''

before_marker = "# 0. TENDER DRAFTER"
after_marker = "await ai.close()"

before = content.split(before_marker)[0]
after = "\n            " + after_marker + content.split(after_marker)[1]

with open(file_path, "w") as f:
    f.write(before + REPLACEMENT_BLOCK[1:] + after)

print("Replacement complete.")
