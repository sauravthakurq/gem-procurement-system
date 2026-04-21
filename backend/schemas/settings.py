from pydantic import BaseModel
from typing import Optional

class LLMSettings(BaseModel):
    engine: str = "groq"  # groq, ollama, or custom
    custom_api_url: Optional[str] = None
    custom_api_key: Optional[str] = None
    custom_model: Optional[str] = None
    
