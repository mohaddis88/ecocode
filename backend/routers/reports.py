"""
EcoCode - Reports Router (routers/reports.py)
CRUD operations for user analysis history.
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import List
from services import firebase_service

router = APIRouter()
security = HTTPBearer()


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    user = firebase_service.verify_id_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    return user


@router.get("")
async def list_reports(current_user: dict = Depends(get_current_user)):
    """Get all reports for the authenticated user."""
    reports = firebase_service.get_user_reports(current_user["uid"])
    return {"reports": reports}


@router.get("/{report_id}")
async def get_report(report_id: str, current_user: dict = Depends(get_current_user)):
    """Get a single report by ID."""
    report = firebase_service.get_report_by_id(report_id, current_user["uid"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    return report


@router.delete("/{report_id}")
async def delete_report(report_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a report. Only the owner can delete their own reports."""
    success = firebase_service.delete_report(report_id, current_user["uid"])
    if not success:
        raise HTTPException(status_code=404, detail="Report not found or unauthorized.")
    return {"message": "Report deleted."}
