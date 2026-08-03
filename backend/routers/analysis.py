"""
EcoCode - Analysis Router (routers/analysis.py)
The main /analyze endpoint - the heart of EcoCode.
"""

import ast
from fastapi import APIRouter, Request, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from middleware.rate_limiter import limiter, ANALYZE_RATE_LIMIT
from models.schemas import AnalysisRequest, AnalysisResponse, RuntimeMetrics, DeviceType
from services import ast_analyzer, dynamic_profiler, recommendation_engine, carbon_calculator, firebase_service

router = APIRouter()
security = HTTPBearer()


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verify Firebase ID token and return the decoded user dict."""
    token = credentials.credentials
    user = firebase_service.verify_id_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    return user


@router.post("/analyze", response_model=AnalysisResponse)
@limiter.limit(ANALYZE_RATE_LIMIT)
async def analyze_code(
    request: Request,
    body: AnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Full analysis pipeline:
    1. Validate Python syntax via AST
    2. Static pattern detection
    3. Dynamic runtime profiling (subprocess)
    4. Carbon footprint calculation
    5. Generate recommendations
    6. Compute efficiency score
    7. Save report to Firestore
    """
    # ---- 1. Input validation ----
    code = body.code.strip()
    if not code:
        raise HTTPException(status_code=422, detail="Code cannot be empty.")

    # ---- 2. Static AST Analysis ----
    static_result = ast_analyzer.analyze_code(code)

    if static_result["syntax_error"]:
        raise HTTPException(
            status_code=422,
            detail=f"Python syntax error: {static_result["syntax_error"]}"
        )

    patterns = static_result["patterns"]

    # ---- 3. Dynamic Profiling ----
    prof_result = dynamic_profiler.profile_code(code)
    runtime = RuntimeMetrics(
        cpu_percent=prof_result["cpu_percent"],
        peak_memory_kb=prof_result["peak_memory_kb"],
        execution_time_s=prof_result["execution_time_s"],
        timed_out=prof_result.get("timed_out", False),
        error=prof_result.get("error"),
    )

    # ---- 4. Carbon Footprint ----
    carbon = carbon_calculator.calculate_carbon(
        execution_time_s=runtime.execution_time_s,
        device_type=body.device_type,
    )

    # ---- 5. Recommendations ----
    recommendations = recommendation_engine.generate_recommendations(patterns)

    # ---- 6. Efficiency Score ----
    score = recommendation_engine.compute_efficiency_score(
        patterns,
        {"cpu_percent": runtime.cpu_percent, "execution_time_s": runtime.execution_time_s},
    )

    # ---- 7. Save to Firestore ----
    report_data = {
        "efficiency_score": score,
        "patterns_found": len(patterns),
        "cpu_metric": runtime.cpu_percent,
        "mem_metric_kb": runtime.peak_memory_kb,
        "exec_time_s": runtime.execution_time_s,
        "co2_grams": carbon.co2_grams,
        "device_type": body.device_type.value,
        "recommendations": [r.model_dump() for r in recommendations],
        # NOTE: Source code is intentionally NOT saved - see AI_RULES.md
    }
    report_id = firebase_service.save_report(current_user["uid"], report_data)

    return AnalysisResponse(
        report_id=report_id,
        efficiency_score=score,
        patterns_found=len(patterns),
        runtime=runtime,
        carbon=carbon,
        recommendations=recommendations,
        static_only=bool(prof_result.get("error")),
    )
