from fastapi import APIRouter
from schemas.common import APIResponse

router = APIRouter()

@router.get("/status", response_model=APIResponse)
async def get_openclaw_status():
    return APIResponse(message="OpenClaw is active")
