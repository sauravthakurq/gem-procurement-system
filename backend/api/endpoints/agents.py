"""
GeM Procurement System - Agent Endpoints
Invoke any of the 8 AI agents and check their status.
Shows real Groq multi-key health and Ollama fallback status.
"""

from fastapi import APIRouter
from schemas.agent import AgentRequest, AgentResponse, AgentStatusResponse
from schemas.common import APIResponse
from schemas.settings import LLMSettings
from services.ai_service import AIService, set_llm_override, get_llm_override
from agents import AGENT_REGISTRY

router = APIRouter()

@router.post("/settings", response_model=APIResponse)
async def update_settings(settings: LLMSettings):
    """Update global AI backend configuration on-the-fly."""
    set_llm_override(settings.model_dump())
    return APIResponse(data=settings.model_dump(), message="AI configuration updated globally!")

@router.get("/settings", response_model=APIResponse)
async def fetch_settings():
    """Fetch current AI backend configuration."""
    return APIResponse(data=get_llm_override())



@router.get("/status", response_model=APIResponse)
async def get_agent_status():
    """Get the status of all 8 AI agents with live AI backend health."""
    agents_info = []
    aliases = {
        "tender_drafter": "The Spec Writer",
        "vendor_scanner": "The Background Checker",
        "bid_evaluator": "The Analyst",
        "fraud_detector": "The CBI",
        "fair_price_ai": "The Economist",
        "compliance_auditor": "The CA",
        "ra_monitor": "The Watchdog",
        "audit_engine": "The Accountant",
    }
    descriptions = {
        "tender_drafter": "Drafts GeM-compliant tender specifications",
        "vendor_scanner": "Background checks and risk assessment",
        "bid_evaluator": "Multi-criteria bid evaluation and ranking",
        "fraud_detector": "Bid rigging and cartel detection",
        "fair_price_ai": "Market price analysis and fair pricing",
        "compliance_auditor": "GFR/CVC/GeM compliance verification",
        "ra_monitor": "Real-time reverse auction monitoring",
        "audit_engine": "Procurement audit trail analysis",
    }
    for name in AGENT_REGISTRY:
        agents_info.append({
            "name": name, "alias": aliases.get(name, ""),
            "status": "active", "description": descriptions.get(name, ""),
        })

    ai_service = AIService()
    health = await ai_service.check_health()
    await ai_service.close()

    # Determine primary backend
    primary = "groq" if health.get("groq") == "connected" else "ollama"

    return APIResponse(data={
        "agents": agents_info,
        "total_active": len(agents_info),
        "ai_backend": primary,
        "ai_health": health,
        "groq_keys": health.get("groq_keys", []),
        "groq_keys_available": health.get("groq_keys_available", 0),
        "groq_keys_total": health.get("groq_keys_total", 0),
        "groq_model": health.get("groq_model", ""),
        "ollama_model": health.get("ollama_model", ""),
    })


@router.post("/invoke", response_model=APIResponse)
async def invoke_agent(request: AgentRequest):
    """Invoke a specific AI agent with a payload. Uses real Groq/Ollama AI."""
    if request.agent_name not in AGENT_REGISTRY:
        return APIResponse(success=False, message=f"Unknown agent: {request.agent_name}")

    ai_service = AIService()
    agent_class = AGENT_REGISTRY[request.agent_name]
    agent = agent_class(ai_service)
    result = await agent.run(request.payload)
    await ai_service.close()
    return APIResponse(data=result, message=f"Agent {request.agent_name} executed via AI")

import httpx

@router.post("/test-connection", response_model=APIResponse)
async def test_llm_connection(settings: dict):
    """Test connection to the specified LLM provider."""
    from config import get_settings
    app_settings = get_settings()
    
    engine = settings.get("engine", "groq")
    try:
        if engine == "groq":
            # Use form key if provided, else fallback to backend .env keys
            api_key = settings.get("custom_api_key", "")
            if not api_key:
                api_keys = settings.get("api_keys", [])
                api_key = next((k for k in api_keys if k.strip()), "")
            if not api_key:
                # Final fallback: use backend's configured Groq key
                configured = app_settings.groq_api_keys_list
                if configured:
                    api_key = configured[0]["key"]
            
            if not api_key:
                return APIResponse(success=False, message="No Groq API key provided. Enter a key starting with 'gsk_...' in the Authentication field.")
            
            url = "https://api.groq.com/openai/v1/chat/completions"
            model = settings.get("custom_model") or app_settings.groq_model
            headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
            payload = {
                "model": model,
                "messages": [{"role": "user", "content": "Say OK"}],
                "max_tokens": 10
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(url, headers=headers, json=payload)
            if res.status_code == 200:
                return APIResponse(success=True, message=f"✅ Connected to Groq Cloud! Model: {model}")
            elif res.status_code == 429:
                return APIResponse(success=True, message=f"⚠️ Groq connected but rate-limited. Try again in 60s. Model: {model}")
            else:
                return APIResponse(success=False, message=f"Groq Error {res.status_code}: {res.text[:200]}")

        elif engine == "ollama":
            ollama_url = app_settings.ollama_base_url
            ollama_model = app_settings.ollama_model
            
            # First try a simple tag list check (fast)
            async with httpx.AsyncClient(timeout=5.0) as client:
                tag_res = await client.get(f"{ollama_url}/api/tags")
            
            if tag_res.status_code != 200:
                return APIResponse(success=False, message=f"Cannot reach Ollama at {ollama_url}. Is 'ollama serve' running?")
            
            # Check if model is available
            models = tag_res.json().get("models", [])
            model_names = [m.get("name", "") for m in models]
            if ollama_model not in model_names and not any(ollama_model.split(":")[0] in m for m in model_names):
                available = ", ".join(model_names[:5]) if model_names else "none"
                return APIResponse(success=False, message=f"Ollama is running but model '{ollama_model}' not found. Available: {available}. Run: ollama pull {ollama_model}")
            
            return APIResponse(success=True, message=f"✅ Local Ollama is reachable! Model: {ollama_model} ready.")

        elif engine == "custom":
            url = settings.get("custom_api_url", "")
            api_key = settings.get("custom_api_key", "")
            model = settings.get("custom_model", "")
            
            if not url:
                return APIResponse(success=False, message="No API URL provided for Custom target.")
            
            headers = {"Content-Type": "application/json"}
            if api_key:
                headers["Authorization"] = f"Bearer {api_key}"
            payload = {"model": model, "messages": [{"role": "user", "content": "Say OK"}], "max_tokens": 10}
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(url, headers=headers, json=payload)
            if res.status_code == 200:
                return APIResponse(success=True, message=f"✅ Connected to Custom API! Model: {model}")
            else:
                return APIResponse(success=False, message=f"Custom API Error {res.status_code}: {res.text[:200]}")
        
        return APIResponse(success=False, message=f"Unknown engine: {engine}")

    except httpx.ConnectError:
        return APIResponse(success=False, message=f"Cannot connect to {engine}. Is the server running?")
    except Exception as e:
        return APIResponse(success=False, message=f"Connection failed: {str(e)}")

