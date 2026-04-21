from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, HttpUrl
from typing import Optional
from services.ai_service import set_llm_override, get_llm_override
import subprocess
import os
import socket

router = APIRouter()

class LLMSettingsRequest(BaseModel):
    engine: str  # 'groq', 'ollama', 'custom'
    custom_api_url: Optional[str] = None
    custom_api_key: Optional[str] = None
    custom_model: Optional[str] = None

@router.get("/llm-settings")
async def get_llm_settings():
    """Get the current LLM settings configuration."""
    return {"status": "success", "data": get_llm_override()}

@router.post("/llm-settings")
async def update_llm_settings(settings: LLMSettingsRequest):
    """
    Update the global LLM engine to allow Custom Local LLMs like LM Studio, Ollama, etc.
    """
    if settings.engine == "custom":
        if not settings.custom_api_url:
            raise HTTPException(status_code=400, detail="custom_api_url is required when engine is 'custom'. Example: http://localhost:1234/v1/chat/completions")
        if not settings.custom_model:
            raise HTTPException(status_code=400, detail="custom_model is required when engine is 'custom'. Example: local-model")

    set_llm_override(settings.model_dump())
    
    return {
        "status": "success", 
        "message": f"LLM backend successfully switched to {settings.engine.upper()}",
        "data": settings.model_dump()
    }

@router.post("/start-ollama")
async def start_ollama():
    """
    Try to start the Ollama engine in the background from the backend.
    """
    try:
        # 1. Check if already running on port 11434
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(1)
            if s.connect_ex(('127.0.0.1', 11434)) == 0:
                return {"status": "success", "message": "Ollama is already running."}
        
        # 2. Try common paths for ollama
        ollama_path = "/usr/local/bin/ollama"
        if not os.path.exists(ollama_path):
             # Try just 'ollama' if not in /usr/local/bin
             ollama_path = "ollama"
        
        # 3. Start it in a detached background process
        # On Mac/Linux we use start_new_session
        subprocess.Popen(
            [ollama_path, "serve"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True
        )
        
        return {"status": "success", "message": "Ollama engine starting in background... Please wait a few seconds."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Backend could not start Ollama: {str(e)}")
