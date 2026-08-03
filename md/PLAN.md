cat > /home/claude/ecocode/PLAN.md << 'HEREDOC'
# PLAN.md - EcoCode FYP-2 Development Plan
**Author:** Alamin Mohaddis Hasan (SUKD2302289) | **Supervisor:** AP Dr. Norriza Hussin

---

## Sprint Overview

| Sprint | Focus | Duration | Status |
|--------|-------|----------|--------|
| Sprint 0 | Setup & Framework Docs | Week 1 | ✅ Complete |
| Sprint 1 | Backend Core Analysis Engine | Week 2–3 | 🔲 |
| Sprint 2 | Recommendation Engine + Carbon Calculator | Week 4 | 🔲 |
| Sprint 3 | Frontend - Landing + Auth + Workspace | Week 5–6 | 🔲 |
| Sprint 4 | Frontend - Dashboard + Visualizer + History | Week 7–8 | 🔲 |
| Sprint 5 | Integration, Testing & PDF Export | Week 9–10 | 🔲 |
| Sprint 6 | Deployment + Polish | Week 11–12 | 🔲 |

---

## Sprint 0 - Setup ✅

- [x] Create PRD.md
- [x] Create ARCHITECTURE.md
- [x] Create AI_RULES.md
- [x] Create PLAN.md
- [x] Create .gitignore
- [x] Create .env.example files
- [ ] Create Firebase project (manual step - see README.md)
- [ ] Initialize Git repository
- [ ] Push to GitHub

---

## Sprint 1 - Backend Core Analysis Engine

### Tasks
- [ ] Set up FastAPI project structure
- [ ] Implement `services/ast_analyzer.py`
  - [ ] Nested loop detection
  - [ ] Redundant calculation detection
  - [ ] `range(len())` pattern
  - [ ] String concat in loop
  - [ ] Mutable default arguments
  - [ ] Bare `except` clauses
  - [ ] List comprehension candidates
- [ ] Implement `services/dynamic_profiler.py`
  - [ ] Subprocess execution with timeout
  - [ ] CPU % capture via psutil
  - [ ] Peak memory capture
  - [ ] Execution time capture
  - [ ] Safety: kill on timeout, memory limit
- [ ] Write unit tests for both services
- [ ] Confirm: `python -m pytest` passes

### Definition of Done
- Both analyzers return structured data matching Pydantic schemas
- Unit tests pass for at least 5 pattern types and 3 profiling scenarios

---

## Sprint 2 - Recommendation Engine + Carbon Calculator

### Tasks
- [ ] Implement `services/recommendation_engine.py`
  - [ ] Map each AST pattern → green code alternative
  - [ ] Include % savings estimate + citation per rule
  - [ ] Efficiency score calculation (0–100)
- [ ] Implement `services/carbon_calculator.py`
  - [ ] IEA SCI formula implementation
  - [ ] Device presets (Laptop / Desktop / Server)
  - [ ] Car-equivalent output function
- [ ] Wire everything together in `routers/analysis.py`
- [ ] Implement rate limiting in `middleware/rate_limiter.py`
- [ ] Implement Firebase token verification in `routers/auth.py`
- [ ] Implement Firestore save in `services/firebase_service.py`

### Definition of Done
- POST `/analyze` returns full AnalysisResponse with score, patterns, CO₂, recommendations
- Firestore document created on each successful analysis

---

## Sprint 3 - Frontend: Landing + Auth + Workspace

### Tasks
- [ ] Set up Vite + React + Tailwind + Framer Motion
- [ ] Implement `pages/Landing.jsx`
  - [ ] Hero section with animated tagline
  - [ ] Climate stats section (animated counters)
  - [ ] "How it works" section (3 steps)
  - [ ] CTA buttons → Auth / Workspace
- [ ] Implement `pages/Auth.jsx`
  - [ ] Login tab
  - [ ] Register tab
  - [ ] Firebase Auth integration via `hooks/useAuth.js`
- [ ] Implement `pages/Workspace.jsx`
  - [ ] CodeMirror editor (Python syntax highlighting)
  - [ ] File upload (.py only, max 50KB)
  - [ ] Device selector (Laptop / Desktop / Server)
  - [ ] Analyze button with loading state
- [ ] Implement `components/Navbar.jsx`
  - [ ] Logo, nav links, auth state (sign out)

### Definition of Done
- User can register, log in, and submit code for analysis
- File upload validated (type + size)
- UI responsive on mobile and desktop

---

## Sprint 4 - Frontend: Dashboard + Visualizer + History

### Tasks
- [ ] Implement `pages/Dashboard.jsx`
  - [ ] Layout: score + CO₂ top row, metrics second row, recommendations below
- [ ] Implement `components/EfficiencyScore.jsx`
  - [ ] Animated radial gauge (SVG)
  - [ ] Color: green (>70), yellow (40-70), red (<40)
- [ ] Implement `components/AirPollutionScene.jsx`
  - [ ] Canvas-based city skyline
  - [ ] Animated smog particles (density = CO₂ level)
  - [ ] Color gradient: clean → moderate → polluted → critical
- [ ] Implement `components/EnergyMetrics.jsx`
  - [ ] CPU % bar chart
  - [ ] RAM usage bar
  - [ ] Execution time display
- [ ] Implement `components/RecommendationCard.jsx`
  - [ ] Pattern name + severity badge
  - [ ] Side-by-side code diff (before/after)
  - [ ] % savings chip
  - [ ] Citation footer
- [ ] Implement `pages/History.jsx`
  - [ ] Fetches reports from Firestore via API
  - [ ] List of cards with score, date, CO₂
  - [ ] Click to view full dashboard

### Definition of Done
- Air pollution scene visually responds to CO₂ level changes
- All recommendations show before/after code
- History page loads and navigates correctly

---

## Sprint 5 - Integration, Testing & PDF Export

### Tasks
- [ ] End-to-end test: Upload code → Analysis → Dashboard → History
- [ ] Test all 8 pattern types with example Python files
- [ ] Test: What happens with syntax errors? (should gracefully fail)
- [ ] Test: What happens with timeout? (should kill subprocess and return error)
- [ ] Implement `FR11 - PDF Export`
  - [ ] Backend: `reportlab` generates PDF
  - [ ] Frontend: Download button triggers API call
- [ ] Cross-browser test (Chrome, Firefox, Safari)
- [ ] Mobile responsiveness check
- [ ] Validate all user inputs (edge cases: empty file, non-Python content in .py)

---

## Sprint 6 - Deployment & Final Polish

### Tasks
- [ ] Set up GitHub repository with branch protection on `main`
- [ ] Configure Vercel for frontend (connect GitHub repo)
- [ ] Configure Render for backend (connect GitHub repo, set env vars)
- [ ] Set environment variables in both platforms (DO NOT commit .env)
- [ ] Test production deployment end-to-end
- [ ] Performance check: Lighthouse score > 85
- [ ] Update README.md with live URL, setup guide, demo screenshots
- [ ] Final demo preparation

---

## Test Cases (Mapped to FRs)

| TC | Scenario | Expected |
|----|----------|----------|
| TC01 | Valid login | Access to workspace |
| TC02 | Invalid login | Error message |
| TC03 | Upload .py file | Editor populated |
| TC04 | Upload .txt file | Rejected with message |
| TC05 | Nested loop code | Pattern detected |
| TC06 | Clean code | High efficiency score |
| TC07 | Syntax error code | Graceful error, no crash |
| TC08 | 10s timeout exceeded | Timeout message shown |
| TC09 | 11th request in 1 min | Rate limit error |
| TC10 | View history | Past reports loaded |
| TC11 | Download PDF | Valid PDF downloaded |
| TC12 | CO₂ visualizer | Smog density matches CO₂ level |
HEREDOC
echo "PLAN.md done"

