"""
GeM Procurement System - Hybrid PDF Processor
Extracts text from PDFs using multiple fallback strategies.
Returns clean extracted text that can be fed directly to AI agents.
"""

import os
import tempfile
import asyncio
import logging
import json
from typing import Union
from concurrent.futures import ThreadPoolExecutor

logger = logging.getLogger(__name__)

# --- Dependencies for Document Parsing ---
# We use try/except to allow graceful degradation.

try:
    from marker.convert import convert_single_pdf
    from marker.models import load_all_models
    HAS_MARKER = True
except ImportError:
    HAS_MARKER = False

try:
    from magic_pdf.pipe.UNIPipe import UNIPipe
    from magic_pdf.rw.DiskReaderWriter import DiskReaderWriter
    import magic_pdf.model as model_config
    HAS_MINERU = True
except ImportError:
    HAS_MINERU = False

try:
    import pdfplumber
    import easyocr
    import numpy as np
    HAS_PDFPLUMBER = True
    reader = easyocr.Reader(['en']) if HAS_PDFPLUMBER else None
except ImportError:
    HAS_PDFPLUMBER = False

try:
    import PyPDF2
    HAS_PYPDF2 = True
except ImportError:
    HAS_PYPDF2 = False


def _extract_with_marker(pdf_path: str) -> str:
    """Primary Strategy: Marker-pdf for high quality layout & tables."""
    if not HAS_MARKER:
        raise ImportError("Marker is not installed. Fallback triggered.")
    
    logger.info("Extracting with Marker...")
    model_lst = load_all_models()
    full_text, images, out_meta = convert_single_pdf(pdf_path, model_lst)
    return full_text


def _extract_with_mineru(pdf_path: str) -> str:
    """Fallback 1: MinerU (magic-pdf) for math, complex columns, and tables."""
    if not HAS_MINERU:
        raise ImportError("MinerU (magic-pdf) is not installed. Fallback triggered.")
    
    logger.info("Extracting with MinerU...")
    with open(pdf_path, "rb") as f:
        pdf_bytes = f.read()

    model_config.__use_inside_model__ = True 
    image_writer = DiskReaderWriter(os.path.dirname(pdf_path))
    
    pipe = UNIPipe(pdf_bytes, {"_pdf_type": "", "model_list": []}, image_writer)
    pipe.pipe_classify()
    pipe.pipe_analyze()
    pipe.pipe_parse()
    
    md_content = pipe.pipe_mk_markdown(os.path.basename(pdf_path), drop_mode="none")
    if isinstance(md_content, list):
        return "\n".join([str(m) for m in md_content])
    return str(md_content)


def _extract_with_pdfplumber_and_ocr(pdf_path: str) -> str:
    """Fallback 2: pdfplumber + easyocr for native PDFs or simple scanned pages."""
    if not HAS_PDFPLUMBER:
        raise ImportError("pdfplumber or easyocr is not installed.")
    
    logger.info("Extracting with pdfplumber + EasyOCR...")
    extracted_text = []

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text and text.strip():
                extracted_text.append(text)
            else:
                logger.info(f"Running OCR on page {page.page_number}...")
                pil_image = page.to_image(resolution=200).original
                image_np = np.array(pil_image)
                ocr_results = reader.readtext(image_np, detail=0, paragraph=True)
                extracted_text.append("\n".join(ocr_results))
                
    return "\n\n".join(extracted_text)


def _extract_with_pypdf2(pdf_path: str) -> str:
    """Fallback 3: PyPDF2 for basic text extraction."""
    if not HAS_PYPDF2:
        raise ImportError("PyPDF2 is not installed.")
    
    logger.info("Extracting with PyPDF2...")
    extracted_text = []
    with open(pdf_path, 'rb') as file:
        pdf_reader = PyPDF2.PdfReader(file)
        for page in pdf_reader.pages:
            text = page.extract_text()
            if text:
                extracted_text.append(text)
    return "\n\n".join(extracted_text)


async def process_pdf(file_path: Union[str, bytes], return_json: bool = False) -> dict:
    """
    Main entry point for processing a PDF using a hybrid strategy.
    
    Args:
        file_path (str | bytes): The path to the PDF, or the PDF file bytes directly.
        return_json (bool): Whether to return a structured JSON response or a Markdown string in the result.
        
    Returns:
        dict: A dictionary containing the extraction status, the strategy used, and the final processed data.
              data is ALWAYS a string (the raw extracted text).
    """
    is_temp = False
    actual_path = file_path

    if isinstance(file_path, bytes):
        fd, temp_path = tempfile.mkstemp(suffix=".pdf")
        os.write(fd, file_path)
        os.close(fd)
        actual_path = temp_path
        is_temp = True
    elif not os.path.exists(file_path):
        return {"status": "error", "message": f"File not found: {file_path}", "data": ""}

    raw_text = ""
    strategy_used = "none"
    loop = asyncio.get_running_loop()

    try:
        # Strategy 1: Marker
        raw_text = await loop.run_in_executor(None, _extract_with_marker, actual_path)
        strategy_used = "Marker"
    except Exception as e1:
        logger.warning(f"Marker strategy failed: {e1}")
        
        try:
            # Fallback 1: MinerU
            raw_text = await loop.run_in_executor(None, _extract_with_mineru, actual_path)
            strategy_used = "MinerU"
        except Exception as e2:
            logger.warning(f"MinerU strategy failed: {e2}")
            
            try:
                # Fallback 2: pdfplumber + EasyOCR
                raw_text = await loop.run_in_executor(None, _extract_with_pdfplumber_and_ocr, actual_path)
                strategy_used = "pdfplumber+easyocr"
            except Exception as e3:
                logger.warning(f"pdfplumber+easyocr strategy failed: {e3}.")
                try:
                    # Fallback 3: PyPDF2
                    raw_text = await loop.run_in_executor(None, _extract_with_pypdf2, actual_path)
                    strategy_used = "PyPDF2"
                except Exception as e4:
                    logger.error(f"All extraction strategies failed. Last error: {e4}")
                    return {"status": "error", "message": "Failed to extract text from PDF using any strategy.", "data": ""}

    if not raw_text or not raw_text.strip():
        return {"status": "error", "message": "Extracted text is empty.", "data": ""}

    # Cleanup temp file
    if is_temp and os.path.exists(actual_path):
        os.remove(actual_path)

    # IMPORTANT: Always return data as a string — no Ollama post-processing dependency
    # The AI agents downstream will process this text directly
    return {
        "status": "success",
        "strategy_used": strategy_used,
        "is_json": False,
        "data": raw_text
    }
