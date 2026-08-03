"""
EcoCode - Firebase Service (services/firebase_service.py)
Author: Alamin Mohaddis Hasan (SUKD2302289)

Wrapper around Firebase Admin SDK for Firestore operations.
Credentials come from environment variables - never hardcoded.

DEV NOTE: The history query deliberately avoids .order_by() to prevent
requiring a Firestore composite index (which requires manual setup in
Firebase Console). Sorting is done in Python instead.
"""

import os
from datetime import datetime
from typing import List, Optional, Dict, Any

import firebase_admin
from firebase_admin import credentials, firestore, auth as firebase_auth
from dotenv import load_dotenv

load_dotenv()

_app = None


def _get_app():
    global _app
    if _app is None:
        cred_dict = {
            "type": "service_account",
            "project_id": os.environ["FIREBASE_PROJECT_ID"],
            "private_key": os.environ["FIREBASE_PRIVATE_KEY"].replace("\\n", "\n"),
            "client_email": os.environ["FIREBASE_CLIENT_EMAIL"],
            "token_uri": "https://oauth2.googleapis.com/token",
        }
        cred = credentials.Certificate(cred_dict)
        _app = firebase_admin.initialize_app(cred)
    return _app


def verify_id_token(id_token: str) -> Optional[Dict[str, Any]]:
    """Verify a Firebase ID token. Returns decoded token or None."""
    _get_app()
    try:
        return firebase_auth.verify_id_token(id_token)
    except Exception:
        return None


def save_report(user_id: str, report_data: Dict[str, Any]) -> str:
    """
    Save analysis report to Firestore. Returns the generated report_id.
    NOTE: Source code is intentionally NOT saved - metrics only.
    """
    _get_app()
    db = firestore.client()
    report_data["user_id"] = user_id
    report_data["created_at"] = datetime.utcnow().isoformat()
    _, doc_ref = db.collection("reports").add(report_data)
    return doc_ref.id


def get_user_reports(user_id: str) -> List[Dict[str, Any]]:
    """
    Get all reports for a user, sorted newest first.
    Sorting done in Python to avoid needing a Firestore composite index.
    """
    _get_app()
    db = firestore.client()

    # Simple query - no order_by to avoid composite index requirement
    docs = db.collection("reports").where("user_id", "==", user_id).stream()

    reports = []
    for doc in docs:
        data = doc.to_dict()
        reports.append({"report_id": doc.id, **data})

    # Sort by created_at descending in Python
    reports.sort(key=lambda r: r.get("created_at", ""), reverse=True)
    return reports


def get_report_by_id(report_id: str, user_id: str) -> Optional[Dict[str, Any]]:
    """Get a single report, verifying it belongs to the requesting user."""
    _get_app()
    db = firestore.client()
    doc = db.collection("reports").document(report_id).get()
    if not doc.exists:
        return None
    data = doc.to_dict()
    # Security: report must belong to requesting user
    if data.get("user_id") != user_id:
        return None
    return {"report_id": doc.id, **data}


def delete_report(report_id: str, user_id: str) -> bool:
    """Delete a report. Returns True if deleted, False if not found/unauthorized."""
    _get_app()
    db = firestore.client()
    doc_ref = db.collection("reports").document(report_id)
    doc = doc_ref.get()
    if not doc.exists or doc.to_dict().get("user_id") != user_id:
        return False
    doc_ref.delete()
    return True
