import uuid
import json
import asyncio
from pathlib import Path

from fastapi import APIRouter, Depends, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.agent_decision import AgentDecision
from services.vision_service import VisionService
from services.hybrid_pdf_processor import process_pdf
from services.ai_service import AIService
from agents.base_agent import AgentConnectionError
from agents.vendor_scanner import VendorScanner
from agents.bid_evaluator import BidEvaluator
from agents.fraud_detector import FraudDetector
from agents.fair_price_ai import FairPriceAI
from agents.compliance_auditor import ComplianceAuditor
from agents.audit_engine import AuditEngine
from agents.ra_monitor import RAMonitor
from loguru import logger

router = APIRouter()
UPLOAD_DIR = Path("/app/uploads") if Path("/app").exists() else Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def _safe_score(value, default=50):
    if isinstance(value, (int, float)):
        return min(100, max(0, float(value)))
    if isinstance(value, str):
        try:
            return min(100, max(0, float(value)))
        except ValueError:
            return default
    return default


def _safe_get(data, key, default=None):
    if isinstance(data, dict):
        return data.get(key, default)
    return default


def _extract(agent_response):
    """Extract the AI result dict from agent response."""
    if not agent_response:
        return {}
    result = agent_response.get("result", {})
    if isinstance(result, str):
        return {"raw_text": result}
    if isinstance(result, dict):
        return result
    return {"raw_text": str(result)}


def _to_markdown(content: dict) -> str:
    """Convert agent result dict into readable markdown for the report."""
    if not content:
        return "No data available."
    
    # If there's a clean raw_text already, use it
    rt = content.get("raw_text", "")
    if rt and len(str(rt).strip()) > 20 and "parse_error" not in str(rt):
        return str(rt)
    
    parts = []
    for k, v in content.items():
        if k in ("raw_text", "parse_error", "raw_response"):
            continue
        label = k.replace("_", " ").title()
        if isinstance(v, list) and v:
            parts.append(f"**{label}:**\n")
            for item in v:
                if isinstance(item, dict):
                    parts.append("- " + " | ".join(f"{ik}: {iv}" for ik, iv in item.items()) + "\n")
                else:
                    parts.append(f"- {item}\n")
            parts.append("\n")
        elif isinstance(v, dict) and v:
            parts.append(f"**{label}:**\n")
            for ik, iv in v.items():
                parts.append(f"- {ik}: {iv}\n")
            parts.append("\n")
        elif v is not None and str(v).strip():
            parts.append(f"**{label}:** {v}\n\n")
    
    return "".join(parts) if parts else "Analysis completed."


async def _save(db, agent_name, resource_id, content, time_ms):
    try:
        db.add(AgentDecision(
            agent_type=agent_name, reference_id=resource_id,
            reference_type="tender", decision_data=content,
            processing_time_ms=time_ms
        ))
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to persist {agent_name}: {e}")


@router.post("/upload/stream")
async def upload_and_process_stream(
    file: UploadFile = File(...),
    resource_type: str = Form("bid_document"),
    resource_id: str = Form(...),
    context: str = Form("government procurement document"),
    db: AsyncSession = Depends(get_db),
):
    async def event_generator():
        ai = None
        try:
            yield f"data: {json.dumps({'step': 'init', 'message': 'Starting upload...'})}\n\n"

            allowed = {"image/jpeg","image/png","image/webp","image/tiff","image/bmp","image/gif","application/pdf"}
            if file.content_type not in allowed:
                yield f"data: {json.dumps({'error': f'Unsupported: {file.content_type}'})}\n\n"
                return

            file_id = uuid.uuid4().hex
            ext = Path(file.filename or "doc.jpg").suffix
            saved_path = UPLOAD_DIR / f"{file_id}{ext}"
            raw_bytes = await file.read()
            with open(saved_path, "wb") as f:
                f.write(raw_bytes)

            yield f"data: {json.dumps({'step': 'ocr_start', 'message': 'Extracting text...'})}\n\n"

            if ext.lower() == ".pdf":
                pdf_res = await process_pdf(str(saved_path), return_json=False)
                extracted = pdf_res.get("data", "")
                if isinstance(extracted, dict):
                    extracted = extracted.get("raw_text", "") or json.dumps(extracted)
                extracted = str(extracted).strip()
                result = {"extracted_text": extracted, "confidence": 0.95 if extracted else 0.1,
                          "document_type": "PDF", "structured_data": {"source": "pdf"}}
            else:
                vision = VisionService()
                result = await vision.extract_text(image_data=raw_bytes, filename=file.filename or "doc.jpg", context=context)
                await vision.close()

            doc_text = str(result.get("extracted_text", "")).strip()
            logger.info(f"Extracted {len(doc_text)} chars")
            yield f"data: {json.dumps({'step': 'ocr_done', 'message': f'Extracted {len(doc_text)} characters'})}\n\n"

            if len(doc_text) < 10:
                yield f"data: {json.dumps({'error': 'Could not extract text. Upload a text-based PDF.'})}\n\n"
                return

            # ── 7-AGENT SEQUENTIAL PIPELINE ──
            agents_analysis = {}
            ai = AIService()
            text = doc_text[:6000]

            # Store raw results for inter-agent data passing
            vs_raw = {}
            ca_raw = {}
            fd_raw = {}
            fp_raw = {}
            be_raw = {}
            ra_raw = {}

            # ─── AGENT 1: VENDOR SCANNER ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'vendor_scanner'})}\n\n"
            try:
                res = await VendorScanner(ai).run({"vendor_data": text})
                vs_raw = _extract(res)
                vs_raw["raw_text"] = _to_markdown(vs_raw)
                score = _safe_score(_safe_get(vs_raw, "overall_risk_score", 30), 30)
                agents_analysis["vendor_scanner"] = {
                    "agent_name": "Vendor Scanner", "agent_alias": "The Background Checker",
                    "score": round(100 - score), "status": "success",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": vs_raw, "summary": _safe_get(vs_raw, "summary", "Vendor background verification completed.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'vendor_scanner', 'data': agents_analysis['vendor_scanner']})}\n\n"
                await _save(db, "Vendor Scanner", resource_id, agents_analysis["vendor_scanner"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"Vendor Scanner failed: {e}")
                yield f"data: {json.dumps({'error': f'Vendor Scanner: {e}'})}\n\n"
                if ai: await ai.close()
                return

            await asyncio.sleep(0.5)

            # ─── AGENT 2: COMPLIANCE AUDITOR ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'compliance_auditor'})}\n\n"
            try:
                res = await ComplianceAuditor(ai).run({
                    "tender_data": text,
                    "vendor_scan_results": json.dumps(vs_raw, default=str)[:3000]
                })
                ca_raw = _extract(res)
                ca_raw["raw_text"] = _to_markdown(ca_raw)
                agents_analysis["compliance_auditor"] = {
                    "agent_name": "Compliance Auditor", "agent_alias": "The CA",
                    "score": _safe_score(_safe_get(ca_raw, "compliance_score", 85), 85),
                    "status": "success",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": ca_raw, "summary": _safe_get(ca_raw, "summary", "Compliance audit completed.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'compliance_auditor', 'data': agents_analysis['compliance_auditor']})}\n\n"
                await _save(db, "Compliance Auditor", resource_id, agents_analysis["compliance_auditor"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"Compliance Auditor failed: {e}")
                yield f"data: {json.dumps({'error': f'Compliance Auditor: {e}'})}\n\n"
                if ai: await ai.close()
                return

            await asyncio.sleep(0.5)

            # ─── AGENT 3: FRAUD DETECTOR ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'fraud_detector'})}\n\n"
            try:
                res = await FraudDetector(ai).run({
                    "doc_text": text,
                    "vendor_scan_results": json.dumps(vs_raw, default=str)[:2000],
                    "compliance_results": json.dumps(ca_raw, default=str)[:2000]
                })
                fd_raw = _extract(res)
                fd_raw["raw_text"] = _to_markdown(fd_raw)
                fraud_score = _safe_score(_safe_get(fd_raw, "fraud_score", 10), 10)
                agents_analysis["fraud_detector"] = {
                    "agent_name": "Fraud Detector", "agent_alias": "The CBI",
                    "score": max(0, 100 - fraud_score), "status": "clear" if fraud_score < 30 else "danger",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": fd_raw, "summary": _safe_get(fd_raw, "summary", "Fraud detection completed.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'fraud_detector', 'data': agents_analysis['fraud_detector']})}\n\n"
                await _save(db, "Fraud Detector", resource_id, agents_analysis["fraud_detector"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"Fraud Detector failed: {e}")
                yield f"data: {json.dumps({'error': f'Fraud Detector: {e}'})}\n\n"
                if ai: await ai.close()
                return

            await asyncio.sleep(0.5)

            # ─── AGENT 4: FAIR PRICE AI ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'fair_price_ai'})}\n\n"
            try:
                res = await FairPriceAI(ai).run({
                    "doc_text": text,
                    "vendor_scan_results": json.dumps(vs_raw, default=str)[:2000],
                    "fraud_results": json.dumps(fd_raw, default=str)[:2000]
                })
                fp_raw = _extract(res)
                fp_raw["raw_text"] = _to_markdown(fp_raw)
                agents_analysis["fair_price_ai"] = {
                    "agent_name": "Fair Price AI", "agent_alias": "The Economist",
                    "score": _safe_score(_safe_get(fp_raw, "price_confidence", 85), 85),
                    "status": "success",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": fp_raw, "summary": _safe_get(fp_raw, "summary", "Fair price analysis completed.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'fair_price_ai', 'data': agents_analysis['fair_price_ai']})}\n\n"
                await _save(db, "Fair Price AI", resource_id, agents_analysis["fair_price_ai"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"Fair Price AI failed: {e}")
                yield f"data: {json.dumps({'error': f'Fair Price AI: {e}'})}\n\n"
                if ai: await ai.close()
                return

            await asyncio.sleep(0.5)

            # ─── AGENT 5: BID EVALUATOR ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'bid_evaluator'})}\n\n"
            try:
                res = await BidEvaluator(ai).run({
                    "doc_text": text,
                    "compliance_results": json.dumps(ca_raw, default=str)[:2000],
                    "fraud_results": json.dumps(fd_raw, default=str)[:2000],
                    "fair_price_results": json.dumps(fp_raw, default=str)[:2000]
                })
                be_raw = _extract(res)
                be_raw["raw_text"] = _to_markdown(be_raw)
                agents_analysis["bid_evaluator"] = {
                    "agent_name": "Bid Evaluator", "agent_alias": "The Analyst",
                    "score": _safe_score(_safe_get(be_raw, "overall_score", 92), 92),
                    "status": "success",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": be_raw, "summary": _safe_get(be_raw, "summary", "Bid evaluation and L1 selection completed.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'bid_evaluator', 'data': agents_analysis['bid_evaluator']})}\n\n"
                await _save(db, "Bid Evaluator", resource_id, agents_analysis["bid_evaluator"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"Bid Evaluator failed: {e}")
                yield f"data: {json.dumps({'error': f'Bid Evaluator: {e}'})}\n\n"
                if ai: await ai.close()
                return

            await asyncio.sleep(0.5)

            # ─── AGENT 6: RA MONITOR ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'ra_monitor'})}\n\n"
            try:
                res = await RAMonitor(ai).run({
                    "doc_text": text,
                    "vendor_scan_results": json.dumps(vs_raw, default=str)[:2000]
                })
                ra_raw = _extract(res)
                ra_raw["raw_text"] = _to_markdown(ra_raw)
                health = _safe_get(ra_raw, "auction_health", "normal")
                agents_analysis["ra_monitor"] = {
                    "agent_name": "RA Monitor", "agent_alias": "The Watchdog",
                    "score": 90 if health == "normal" else 50,
                    "status": "clear" if health == "normal" else "warning",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": ra_raw, "summary": _safe_get(ra_raw, "summary", "Reverse auction monitoring completed.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'ra_monitor', 'data': agents_analysis['ra_monitor']})}\n\n"
                await _save(db, "RA Monitor", resource_id, agents_analysis["ra_monitor"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"RA Monitor failed: {e}")
                yield f"data: {json.dumps({'error': f'RA Monitor: {e}'})}\n\n"
                if ai: await ai.close()
                return

            await asyncio.sleep(0.5)

            # ─── AGENT 7: AUDIT ENGINE ───
            yield f"data: {json.dumps({'step': 'agent_start', 'agent': 'audit_engine'})}\n\n"
            try:
                all_results = {
                    "vendor_scanner": {k: v for k, v in vs_raw.items() if k != "raw_text"},
                    "compliance_auditor": {k: v for k, v in ca_raw.items() if k != "raw_text"},
                    "fraud_detector": {k: v for k, v in fd_raw.items() if k != "raw_text"},
                    "fair_price_ai": {k: v for k, v in fp_raw.items() if k != "raw_text"},
                    "bid_evaluator": {k: v for k, v in be_raw.items() if k != "raw_text"},
                    "ra_monitor": {k: v for k, v in ra_raw.items() if k != "raw_text"},
                }
                res = await AuditEngine(ai).run({
                    "doc_text": text,
                    "all_agent_results": json.dumps(all_results, default=str)[:4000],
                    "procurement_id": resource_id
                })
                ae_raw = _extract(res)
                ae_raw["raw_text"] = _to_markdown(ae_raw)
                agents_analysis["audit_engine"] = {
                    "agent_name": "Audit Engine", "agent_alias": "The Accountant",
                    "score": _safe_score(_safe_get(ae_raw, "confidence_score", 95), 95),
                    "status": "success",
                    "processing_time_ms": res.get("processing_time_ms", 0),
                    "details": ae_raw, "summary": _safe_get(ae_raw, "summary", "Final audit report generated.")
                }
                yield f"data: {json.dumps({'step': 'agent_done', 'agent': 'audit_engine', 'data': agents_analysis['audit_engine']})}\n\n"
                await _save(db, "Audit Engine", resource_id, agents_analysis["audit_engine"], res.get("processing_time_ms", 0))
            except Exception as e:
                logger.error(f"Audit Engine failed: {e}")
                yield f"data: {json.dumps({'error': f'Audit Engine: {e}'})}\n\n"
                if ai: await ai.close()
                return

            # ── DONE ──
            await ai.close()
            ai = None

            yield f"data: {json.dumps({'step': 'complete', 'data': {'document_id': file_id, 'filename': file.filename or 'unknown', 'document_type': result.get('document_type'), 'extracted_text': doc_text[:500], 'confidence': result.get('confidence', 0), 'agents_analysis': agents_analysis, 'extracted_text_preview': doc_text[:500]}})}\n\n"

        except Exception as e:
            logger.error(f"Stream error: {e}")
            yield f"data: {json.dumps({'error': f'Server Error: {str(e)}'})}\n\n"
            if ai:
                try: await ai.close()
                except: pass

    return StreamingResponse(event_generator(), media_type="text/event-stream")
