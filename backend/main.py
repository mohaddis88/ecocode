"""
EcoCode Backend - FastAPI Application Entry Point
Author: Alamin Mohaddis Hasan (SUKD2302289)
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from middleware.rate_limiter import limiter
from routers import analysis, reports, auth, extension

load_dotenv()

app = FastAPI(
    title="EcoCode API",
    description="Energy-Efficient Code Analysis System - FYP-2",
    version="2.0.0",
)

# Rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS - allow both web app and VS Code extension (extension uses localhost)
allowed_origins = [
    os.getenv("ALLOWED_ORIGIN", "http://localhost:5173"),
    "vscode-webview://",  # VS Code webview panels
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router,      prefix="/auth",    tags=["Authentication"])
app.include_router(analysis.router,  prefix="",         tags=["Analysis"])
app.include_router(reports.router,   prefix="/reports", tags=["Reports"])
app.include_router(extension.router, prefix="",         tags=["VS Code Extension"])


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "EcoCode API v2.0"}
