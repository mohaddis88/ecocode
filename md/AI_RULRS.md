cat > /home/claude/ecocode/AI_RULES.md << 'HEREDOC'
# AI_RULES.md - EcoCode Developer & AI Contribution Guidelines
**Version:** 2.0 | **Author:** Alamin Mohaddis Hasan (SUKD2302289)

---

## Purpose

This file governs how AI tools (GitHub Copilot, Claude, ChatGPT, etc.) and future human developers should interact with the EcoCode codebase. It defines what AI is and is not allowed to do, coding conventions, and the roadmap for extending the system.

---

## 1. What AI Tools CAN Do in This Project

- Suggest code completions within existing service files
- Generate new test cases for `services/` modules
- Help write docstrings and comments
- Suggest UI micro-animations within the established design system
- Generate new pattern detection rules that follow the `PatternRule` schema in `services/recommendation_engine.py`

---

## 2. What AI Tools CANNOT Do Without Human Review

- Modify `services/dynamic_profiler.py` - sandboxing logic is security-critical
- Change any Firebase security rules or Auth configuration
- Modify `.env`, `.env.example`, or any file containing credential templates
- Add new API endpoints without updating `ARCHITECTURE.md`
- Change the CO₂ calculation formula in `services/carbon_calculator.py` without updating the cited standard
- Alter rate limiting thresholds in `middleware/rate_limiter.py`

---

## 3. Language Support Policy

**Current Support: Python 3.x ONLY**

This was a deliberate scope decision for FYP-2. The AST analyzer, dynamic profiler, and recommendation engine are all Python-specific. Do NOT generalize them without reading this section.

### For Future Developers - How to Add a New Language:

The architecture supports extension via a protocol pattern. To add JavaScript support (recommended next step):

1. Create `services/ast_analyzer_js.py` - use the `esprima` library (Node.js) via subprocess call, or `pyjsparser` in Python. Mirror the `IPatternAnalyzer` interface defined in `services/ast_analyzer.py`.
2. Create `services/dynamic_profiler_js.py` - use Node.js subprocess execution with the same timeout/resource approach.
3. Create `services/recommendation_engine_js.py` - define JS-specific green code rules (e.g., `forEach` → `for...of`, `var` → `const`/`let`, promise chains → async/await).
4. In `routers/analysis.py`, detect file extension and route to the correct analyzer.
5. Update `PRD.md` and `ARCHITECTURE.md` to reflect the new language.
6. Add language selector to the frontend `Workspace.jsx`.

Do NOT try to make one analyzer work for all languages - keep them separate and well-typed.

---

## 4. Coding Standards

### Python (Backend)
- Python 3.11+
- Type hints on all function signatures
- Pydantic models for all request/response schemas
- Docstrings on all public functions (Google style)
- No bare `except` clauses - always specify exception type
- Constants in `UPPER_SNAKE_CASE`
- Max line length: 100 characters

### JavaScript/JSX (Frontend)
- React functional components only (no class components)
- Props destructured at the top of each component
- No inline styles - use Tailwind classes
- Custom hooks prefixed with `use`
- All API calls go through `hooks/useAnalysis.js` - never fetch directly from a component

### General
- No hardcoded secrets anywhere - use `.env`
- All user input validated before processing (frontend AND backend)
- Every commit should reference a task from `PLAN.md`

---

## 5. The Recommendation Engine Rules Contract

Every rule added to the recommendation engine MUST follow this structure:

```python
{
    "pattern_id": "UNIQUE_ID",       # e.g., "NESTED_LOOP_001"
    "pattern_name": "Human readable name",
    "severity": "low" | "medium" | "high",
    "detection_fn": callable,         # Returns list of line numbers
    "description": "What it is",
    "inefficient_example": "code string",
    "green_alternative": "code string",
    "estimated_saving_pct": number,   # Based on published research
    "citation": "Author (Year). Title. DOI."
}
```

Rules that do not cite a source are NOT accepted into the codebase.

---

## 6. CO₂ Calculation Standard

The carbon footprint calculation follows the **Green Software Foundation Software Carbon Intensity (SCI)** specification:

```
C = E × I × M
```
Where:
- `C` = Carbon (gCO₂eq)
- `E` = Energy consumed (kWh) = `device_power_W × time_s / 3,600,000`
- `I` = Carbon Intensity of grid = **475 gCO₂/kWh** (IEA global average, 2023)
- `M` = Marginal factor (PUE: 1.0 for laptop, 1.5 for server)

**Device Power Defaults (W):**
- Laptop: 35W
- Desktop: 65W
- Server: 200W

**Do NOT change these values without:**
1. Citing a newer IEA or Green Software Foundation standard
2. Updating the citation in `services/carbon_calculator.py`
3. Documenting the change here

---

## 7. Security Rules (Non-Negotiable)

1. **Never log user-submitted code** to console or files
2. **Never persist code** to the database - only metrics and recommendations
3. **Always validate** the Firebase ID token before processing any request
4. **Always run** user code in a subprocess (never `exec()` or `eval()`)
5. **Always enforce** the 10-second timeout on subprocess execution
6. **Rate limit** the `/analyze` endpoint - 10 requests per minute per IP is the maximum
HEREDOC
echo "AI_RULES.md done"

