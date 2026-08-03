"""
EcoCode - Auth Router (routers/auth.py)
Token verification endpoint.
"""

from fastapi import APIRouter, HTTPException
from models.schemas import TokenVerifyRequest
from services import firebase_service

router = APIRouter()


@router.post("/verify")
async def verify_token(body: TokenVerifyRequest):
    """Verify a Firebase ID token. Used by the frontend after login."""
    user = firebase_service.verify_id_token(body.id_token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token.")
    return {"uid": user["uid"], "email": user.get("email")}
