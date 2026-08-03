# ARCHITECTURE.md - EcoCode System Architecture
**Version:** 2.0 (FYP-2) | **Author:** Alamin Mohaddis Hasan (SUKD2302289)
**Last Updated:** April 2026

---

## 1. Full System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER                                  │
│         React 18 + Vite + Tailwind CSS + Framer Motion         │
│                                                                 │
│  /           → Landing.jsx    (climate stats, hero, CTA)       │
│  /auth       → Auth.jsx       (login, register, forgot pw)     │
│  /workspace  → Workspace.jsx  (code editor + file upload)      │
│  /dashboard/:id → Dashboard.jsx (report, visualizer, recs)     │
│  /history    → History.jsx    (past analyses)                  │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTPS REST API (JSON)
                         │ Authorization: Bearer <Firebase ID Token>
┌────────────────────────▼────────────────────────────────────────┐
│                   BACKEND - Python FastAPI                      │
│                   localhost:8000 (dev)                          │
│                   ecocode-api.onrender.com (prod)               │
│                                                                 │
│  POST /analyze        ← main analysis endpoint (rate limited)  │
│  POST /auth/verify    ← token verification                     │
│  GET  /reports        ← fetch user history                     │
│  GET  /reports/{id}   ← fetch single report                    │
│  DELETE /reports/{id} ← delete a report                        │
│  GET  /health         ← health check                           │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │               Analysis Pipeline                          │   │
│  │                                                          │   │
│  │  1. ast_analyzer.py        Static pattern detection      │   │
│  │     └─ 7 detectors:                                      │   │
│  │        · Nested loops (O(n²))                            │   │
│  │        · range(len()) anti-pattern                       │   │
│  │        · String concat in loop                           │   │
│  │        · List comp → generator candidate                 │   │
│  │        · Mutable default arguments                       │   │
│  │        · Bare except clauses                             │   │
│  │        · Repeated calculation in loop                    │   │
│  │                                                          │   │
│  │  2. dynamic_profiler.py    Runtime measurement           │   │
│  │     └─ Subprocess sandbox (10s timeout)                  │   │
│  │        · CPU % via psutil                                │   │
│  │        · Peak memory via tracemalloc                     │   │
│  │        · Execution time via perf_counter                 │   │
│  │                                                          │   │
│  │  3. carbon_calculator.py   CO₂ estimation                │   │
│  │     └─ IEA SCI formula: C = E × I × PUE                 │   │
│  │        · Laptop:  35W,  PUE 1.0                          │   │
│  │        · Desktop: 65W,  PUE 1.1                          │   │
│  │        · Server:  200W, PUE 1.5                          │   │
│  │        · Carbon intensity: 475 gCO₂/kWh (IEA 2023)      │   │
│  │                                                          │   │
│  │  4. recommendation_engine.py  Green code rules           │   │
│  │     └─ 8 rules, each with:                               │   │
│  │        · Before/after code snippet                       │   │
│  │        · Estimated % saving                              │   │
│  │        · Peer-reviewed citation                          │   │
│  │        · Efficiency score (0–100)                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Middleware:                                                    │
│  · CORS - only allows frontend origin                          │
│  · Rate limiter - 10 requests/min/IP on /analyze               │
│  · Firebase token verification on all protected routes         │
└────────────────────────┬────────────────────────────────────────┘
                         │ Firebase Admin SDK
┌────────────────────────▼────────────────────────────────────────┐
│                  FIREBASE (Google Cloud)                         │
│                                                                  │
│  Authentication          │  Cloud Firestore                      │
│  · Email/Password        │  Collection: reports/{reportId}       │
│  · Token verification    │  · user_id                            │
│  · Password reset email  │  · created_at                         │
│                          │  · efficiency_score                   │
│                          │  · cpu_metric, mem_metric_kb          │
│                          │  · exec_time_s                        │
│                          │  · co2_grams, device_type             │
│                          │  · patterns_found                     │
│                          │  · recommendations[] (array)          │
│                          │  NOTE: source code is NEVER stored    │
└──────────────────────────────────────────────────────────────────┘

---

## 2. Complete File Structure

ecocode/
├── .gitignore
├── .env.example
├── README.md
├── PRD.md
├── ARCHITECTURE.md          ← this file
├── AI_RULES.md
├── PLAN.md
│
├── backend/                 ← Python FastAPI server
│   ├── .env                 SECRET - never commit
│   ├── main.py              App entry, CORS, middleware, routers
│   ├── requirements.txt
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py       All Pydantic request/response models
│   │
│   ├── services/            Core analysis logic
│   │   ├── __init__.py
│   │   ├── ast_analyzer.py          7-pattern static analysis
│   │   ├── dynamic_profiler.py      Safe subprocess profiling
│   │   ├── recommendation_engine.py 8 green code rules + scoring
│   │   ├── carbon_calculator.py     IEA SCI CO₂ formula
│   │   └── firebase_service.py      Firestore read/write
│   │
│   ├── routers/             API endpoint definitions
│   │   ├── __init__.py
│   │   ├── analysis.py      POST /analyze
│   │   ├── auth.py          POST /auth/verify
│   │   └── reports.py       GET/DELETE /reports
│   │
│   └── middleware/
│       ├── __init__.py
│       └── rate_limiter.py  10 req/min/IP via slowapi
│
├── frontend/                ← React + Vite + Tailwind
│   ├── .env                 SECRET - never commit
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   │
│   └── src/
│       ├── main.jsx
│       ├── App.jsx           Router + ProtectedRoute
│       ├── index.css         Tailwind directives + global styles
│       │
│       ├── firebase/
│       │   └── config.js     Firebase init (reads .env)
│       │
│       ├── hooks/
│       │   ├── useAuth.js    Firebase Auth state hook
│       │   └── useAnalysis.js API calls + loading state
│       │
│       ├── pages/
│       │   ├── Landing.jsx   Hero + climate stats + CTA
│       │   ├── Auth.jsx      Login / Register / Forgot Password
│       │   ├── Workspace.jsx Code editor + file upload
│       │   ├── Dashboard.jsx Full analysis report
│       │   ├── Profile.jsx 
│       │   └── History.jsx   Past analyses list
│       │
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── AirPollutionScene.jsx  Canvas CO₂ visualizer
│       │   ├── CodeEditor.jsx         CodeMirror Python editor
│       │   ├── EfficiencyScore.jsx    Animated radial gauge
│       │   ├── EnergyMetrics.jsx      CPU/RAM/time bars
│       │   └── RecommendationCard.jsx Before/after code diff
│       │
│       └── utils/
│           └── pdfExport.js  jsPDF report generator
│
├── ecocode-vscode/          ← NEW folder, same level as backend/frontend
│   ├── extension.js         ← The entire extension logic
│   ├── package.json         ← Extension manifest
│   ├── README.md
│   ├── .vscodeignore
│   └── images/
│       ├── icon.svg
│       └── icon.png         ← Used by VS Code marketplace

---

## 3. API Request Flow (What happens when you click Analyze)

1. User clicks "Run Analysis" in Workspace.jsx
2. useAnalysis.js calls getToken() → Firebase gives a JWT token
3. POST /analyze sent with:
   { code: "...", device_type: "laptop" }
   Header: Authorization: Bearer <token>
4. FastAPI rate limiter checks: < 10 requests/min from this IP?
5. get_current_user() verifies token with Firebase Admin SDK
6. ast_analyzer.analyze_code() runs - finds patterns (no execution)
7. dynamic_profiler.profile_code() runs - executes in subprocess
8. carbon_calculator.calculate_carbon() runs - IEA SCI formula
9. recommendation_engine.generate_recommendations() runs
10. recommendation_engine.compute_efficiency_score() runs
11. firebase_service.save_report() writes to Firestore
12. AnalysisResponse returned to frontend
13. navigate('/dashboard/:reportId') called
14. Dashboard.jsx renders score, pollution scene, metrics, recs

---

## 4. Security Model

· Firebase ID tokens verified on EVERY protected request
· Submitted code executed in subprocess - never eval() or exec()
· 10 second hard timeout on all code execution
· 100KB max file size (frontend + backend both enforce)
· Source code NEVER stored in database - metrics only
· Rate limiting: 10 analysis requests per minute per IP
· CORS: only the configured frontend origin is allowed
· All secrets in .env files - never in source code
· .gitignore excludes all .env files and Firebase JSON keys

---

## 5. Deployment (When Ready)

Frontend → Vercel
· Connect GitHub repo → set Root Directory to frontend
· Add all VITE_* environment variables in Vercel dashboard
· Auto-deploys on every git push to main

Backend → Render.com
· Connect GitHub repo → set Root Directory to backend
· Build command: pip install -r requirements.txt
· Start command: uvicorn main:app --host 0.0.0.0 --port $PORT
· Add FIREBASE_* and ALLOWED_ORIGIN environment variables

Update ALLOWED_ORIGIN in backend .env to your Vercel URL before deploying.
