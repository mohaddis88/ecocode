# EcoCode - VS Code Extension

Real-time energy efficiency linting for Python developers.
Detects energy smells, shows CO₂ estimates, and suggests green code
alternatives directly inside VS Code - as you write.

---

## What It Does

When you open or save a `.py` file, EcoCode silently analyzes it and shows
results directly in your editor. No browser. No uploading. No leaving VS Code.

```python
def find_duplicates(scores):
    duplicates = []
    for i in range(len(scores)):      # ← 🟡 range(len()) anti-pattern
        for j in range(len(scores)):  # ← 🔴 Nested loop - O(n²) complexity
            if scores[i] == scores[j]:
                duplicates.append(scores[i])
```

Hover over any underlined line to see:
- What the pattern is and why it wastes energy
- The green alternative code
- Estimated % energy saving
- Scientific citation

## Features

- **Inline squiggly lines** - Red (high), Amber (medium), Green (low severity)
- **Hover tooltips** - Pattern name, description, one-line fix preview
- **Status bar score** - `⚡ EcoCode: 73/100 · 3 issues · 0.000047g CO₂` always visible
- **Problems panel** - All issues in VS Code's built-in Problems tab
- **Auto-analysis on save** - Re-analyzes every time you save
- **Open in browser** - One command to open the full EcoCode web report

---

## Requirements

- The EcoCode backend must be running (`uvicorn main:app --reload --port 8000`)
- Python files only (`.py`)

---

## Setup

### Step 1 - Generate your Extension API Key

In your terminal, run:
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Copy the output. Example: `a3f8c2d1e4b5...`

### Step 2 - Add it to backend `.env`

Open `backend/.env` and add:
```
EXTENSION_API_KEY=a3f8c2d1e4b5...
```

Restart your backend after saving.

### Step 3 - Configure the extension in VS Code

Press `Ctrl+Shift+P` → type `EcoCode: Configure Settings`

Set these two values:
- **ecocode.apiKey** - paste the key from Step 1
- **ecocode.apiUrl** - `http://localhost:8000` (default, no change needed)

### Step 4 - Open any Python file

Save it (`Ctrl+S`) - EcoCode will analyze it automatically.
Watch the status bar at the bottom right for the score.

---

## Commands

| Command | Description |
|---------|-------------|
| `EcoCode: Analyze Current File` | Manually trigger analysis |
| `EcoCode: Open Full Report in Browser` | Open EcoCode web app |
| `EcoCode: Configure Settings` | Open extension settings |
| `EcoCode: Clear All Diagnostics` | Remove all squiggly lines |

---

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `ecocode.apiUrl` | `http://localhost:8000` | Backend URL |
| `ecocode.apiKey` | *(empty)* | Extension API key |
| `ecocode.deviceType` | `laptop` | Device for CO₂ calculation |
| `ecocode.analyzeOnSave` | `true` | Auto-analyze on save |
| `ecocode.showCO2InStatusBar` | `true` | Show CO₂ in status bar |
| `ecocode.webAppUrl` | `http://localhost:5173` | Web app URL |

---

## Detected Patterns

| Pattern | Severity | Typical Saving |
|---------|----------|---------------|
| Nested Loop (O(n²)) | 🔴 High | ~40% CPU |
| Nested While Loop | 🔴 High | ~35% CPU |
| String Concat in Loop | 🟡 Medium | ~22% memory |
| List Comp → Generator | 🟡 Medium | ~35% memory |
| Mutable Default Argument | 🟡 Medium | ~15% memory |
| Repeated Calculation in Loop | 🟡 Medium | ~12% CPU |
| range(len()) Anti-Pattern | 🟢 Low | ~8% CPU |
| Bare except Clause | 🟢 Low | ~5% stability |

---

## Built By

Alamin Mohaddis Hasan (SUKD2302289)
SEGi University - FYP-2
Supervised by AP Dr. Norriza Hussin
