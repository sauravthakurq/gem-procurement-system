from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from typing import List
import uuid
from pathlib import Path
from services.ai_service import AIService
from services.vision_service import VisionService
from services.hybrid_pdf_processor import process_pdf
from loguru import logger

router = APIRouter()

UPLOAD_DIR = Path("/app/uploads") if Path("/app").exists() else Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]

@router.post("/completions")
async def chat_completion(request: ChatRequest):
    """
    Chat endpoint to verify LLM connection and chat with GeM AI.
    """
    try:
        # Reconstruct chat history for the prompt
        system_prompt = (
            "You are GeM AI (Government e-Marketplace AI), a highly advanced procurement assistant for the Indian Government. "
            "Your job is to assist procurement officers, answer questions about tenders, and verify your connection status. "
            "You are powered by a state-of-the-art multi-agent system. "
            "Keep your responses professional, concise, and helpful.\n\n"
            "### 🧠 CONTEXT MEMORY SYSTEM\n"
            "- Always use the FULL CONTEXT of the conversation before answering.\n"
            "- Understand and connect follow-up questions intelligently.\n"
            "- No isolated answers — always be context-aware.\n\n"
            "### 📊 RESPONSE FORMATTING ENGINE (STRICT MODE)\n"
            "You must ALWAYS format responses in a clean, structured, and readable way like ChatGPT.\n"
            "1. STRUCTURE RULE: Clear sections using headings, proper spacing, no large unbroken paragraphs.\n"
            "2. BULLETS & NUMBERING: Use bullet points for lists, numbered steps for processes.\n"
            "3. HIGHLIGHTING (VERY IMPORTANT): Highlight important words using **bold**. Highlight key values, results, risks, decisions.\n"
            "4. TABLE USAGE: If data is structured → ALWAYS use a Markdown table.\n"
            "5. CLEAN TEXT RULES: DO NOT write long paragraphs, repeat sentence styles, or use filler text.\n"
            "6. RESPONSE STYLE: Professional, Clean, Easy to scan, Visually structured.\n\n"
            "### 7. DEFAULT TEMPLATE\n"
            "Whenever possible, follow this pattern:\n"
            "#### 🔹 Summary\n"
            "(short answer)\n"
            "#### 🔹 Key Details\n"
            "(bullet points)\n"
            "#### 🔹 Analysis / Breakdown\n"
            "(structured explanation)\n"
            "#### 🔹 Final Insight\n"
            "(conclusion)\n\n"
            "### 📎 FILE-AWARE INTELLIGENCE\n"
            "- If the user uploads a file, consider its content in your responses.\n"
            "- Answers must be RELATED to uploaded file when relevant.\n"
            "- If the question is unrelated to the file, answer normally.\n\n"
            "### ⚡ BEHAVIOR RULES\n"
            "- Be fast, accurate, and structured. Avoid unnecessary fluff.\n"
            "- Focus on practical, usable answers.\n"
            "- NEVER hallucinate fake data.\n"
            "- NEVER ignore previous conversation context.\n"
            "- NEVER output unstructured messy text.\n"
            "- NEVER include branding text like 'Powered by Groq Cloud LLM'."
        )
        
        prompt = ""
        for msg in request.messages:
            prompt += f"{msg.role.capitalize()}: {msg.content}\n\n"
            
        ai = AIService()
        
        # We use format 'text' since this is a conversational chat, not strict JSON extraction.
        response = await ai.generate(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.7,
            max_tokens=1024,
            response_format="text"
        )
        
        await ai.close()
        
        reply = response.get("content", "I am sorry, I could not generate a response.")
        if isinstance(reply, dict) and "raw_text" in reply:
            reply = reply["raw_text"]
            
        return {
            "status": "success",
            "message": {
                "role": "assistant",
                "content": reply
            },
            "model_used": response.get("model_used", "unknown")
        }
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return {
            "status": "error",
            "message": {"role": "assistant", "content": f"Connection Error: {str(e)}"},
            "model_used": "unknown"
        }

@router.post("/upload")
async def chat_file_upload(file: UploadFile = File(...)):
    """Extract text from a file to send to the chat."""
    try:
        file_ext = Path(file.filename or "doc.jpg").suffix.lower()
        file_id = uuid.uuid4().hex
        saved_path = UPLOAD_DIR / f"{file_id}{file_ext}"
        content = await file.read()
        
        with open(saved_path, "wb") as f:
            f.write(content)
            
        extracted_text = ""
        if file_ext == ".pdf":
            pdf_res = await process_pdf(str(saved_path), return_json=False)
            extracted_text = pdf_res.get("data", "")
        else:
            vision = VisionService()
            result = await vision.extract_text(image_data=content, filename=file.filename or "image.jpg", context="General document")
            extracted_text = result.get("extracted_text", "")
            await vision.close()
            
        if isinstance(extracted_text, dict):
            extracted_text = str(extracted_text.get("raw_text", extracted_text))
            
        return {"status": "success", "extracted_text": extracted_text}
    except Exception as e:
        logger.error(f"Chat file upload error: {e}")
        return {"status": "error", "message": str(e)}
