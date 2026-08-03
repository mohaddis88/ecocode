"""
EcoCode - Pydantic Schemas (Request & Response Models)
All data flowing through the API is validated against these models.
"""

from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class DeviceType(str, Enum):
    laptop = "laptop"
    desktop = "desktop"
    server = "server"


class Severity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class AnalysisRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=102400, description="Python source code (max 100KB)")
    device_type: DeviceType = DeviceType.laptop


class PatternDetected(BaseModel):
    pattern_id: str
    pattern_name: str
    severity: Severity
    line_number: int
    description: str


class Recommendation(BaseModel):
    pattern_id: str
    pattern_name: str
    severity: Severity
    line_number: int
    description: str
    inefficient_code: str
    green_code: str
    estimated_saving_pct: float
    citation: str


class RuntimeMetrics(BaseModel):
    cpu_percent: float
    peak_memory_kb: float
    execution_time_s: float
    timed_out: bool = False
    error: Optional[str] = None


class CarbonFootprint(BaseModel):
    co2_grams: float
    energy_kwh: float
    device_type: DeviceType
    car_km_equivalent: float
    phone_charges_equivalent: float
    description: str


class AnalysisResponse(BaseModel):
    report_id: Optional[str] = None
    efficiency_score: float = Field(ge=0, le=100)
    patterns_found: int
    runtime: RuntimeMetrics
    carbon: CarbonFootprint
    recommendations: List[Recommendation]
    static_only: bool = False  # True if dynamic profiling failed/timed out


class TokenVerifyRequest(BaseModel):
    id_token: str


class ReportSummary(BaseModel):
    report_id: str
    created_at: str
    efficiency_score: float
    co2_grams: float
    device_type: str
    patterns_found: int
