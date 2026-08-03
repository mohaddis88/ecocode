"""
EcoCode - VS Code Extension Router (routers/extension.py)
Author: Alamin Mohaddis Hasan (SUKD2302289)

A lightweight /analyze/quick endpoint specifically for the VS Code extension.
No Firebase auth required - uses a simple API key from .env instead.
Code is analyzed in real time as the developer saves their file.
Results are NOT saved to Firestore (extension is stateless by design).

DEV NOTE: This endpoint exists because VS Code extensions cannot easily
run a browser-based Firebase auth flow. A static API key stored in
VS Code settings is the standard pattern for editor extensions.
"""

import os
from fastapi import APIRouter, HTTPException, Header
from typing import Optional
from models.schemas import AnalysisRequest, AnalysisResponse, RuntimeMetrics, DeviceType
from services import ast_analyzer, dynamic_profiler, recommendation_engine, carbon_calculator

router = APIRouter()

# Extension API key - set in backend .env as EXTENSION_API_KEY
# Generate any random string, e.g.: python -c "import secrets; print(secrets.token_hex(32))"
EXTENSION_API_KEY = os.getenv("EXTENSION_API_KEY", "")


def _verify_extension_key(x_api_key: Optional[str]) -> None:
    """Verify the extension API key from request header."""
    if not EXTENSION_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Extension API key not configured on server. Add EXTENSION_API_KEY to backend .env"
        )
    if x_api_key != EXTENSION_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid extension API key.")


@router.post("/analyze/quick", response_model=AnalysisResponse)
async def quick_analyze(
    body: AnalysisRequest,
    x_api_key: Optional[str] = Header(None),
):
    """
    Lightweight analysis for the VS Code extension.
    - No Firebase auth (uses static API key instead)
    - No Firestore save (results returned only, not persisted)
    - Same analysis pipeline as /analyze
    """
    _verify_extension_key(x_api_key)

    code = body.code.strip()
    if not code:
        raise HTTPException(status_code=422, detail="Code cannot be empty.")

    # Static AST analysis
    static_result = ast_analyzer.analyze_code(code)
    if static_result["syntax_error"]:
        raise HTTPException(
            status_code=422,
            detail=f"Python syntax error: {static_result['syntax_error']}"
        )

    patterns = static_result["patterns"]

    # Dynamic profiling
    prof = dynamic_profiler.profile_code(code)
    runtime = RuntimeMetrics(
        cpu_percent=prof["cpu_percent"],
        peak_memory_kb=prof["peak_memory_kb"],
        execution_time_s=prof["execution_time_s"],
        timed_out=prof.get("timed_out", False),
        error=prof.get("error"),
    )

    # Carbon footprint
    carbon = carbon_calculator.calculate_carbon(
        execution_time_s=runtime.execution_time_s,
        device_type=body.device_type,
    )

    # Recommendations + score
    recommendations = recommendation_engine.generate_recommendations(patterns)
    score = recommendation_engine.compute_efficiency_score(
        patterns,
        {"cpu_percent": runtime.cpu_percent, "execution_time_s": runtime.execution_time_s},
    )

    # NOTE: No Firestore save here - extension results are not persisted
    return AnalysisResponse(
        report_id=None,  # No report ID - not saved
        efficiency_score=score,
        patterns_found=len(patterns),
        runtime=runtime,
        carbon=carbon,
        recommendations=recommendations,
        static_only=bool(prof.get("error")),
    )
