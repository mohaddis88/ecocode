# EcoCode - Green Software Analysis System

**Winner: Best Degree Project - Technovation 2026, SEGi University**

> Making green coding as normal as fixing a bug.

EcoCode is a full-stack web application that analyses Python source code for
energy inefficiency, estimates its carbon footprint, and provides actionable
green code alternatives. It also includes a Visual Studio Code extension for
real-time in-editor detection and an AI-powered report assistant.

Built as FYP-2 by **Alamin Mohaddis Hasan (SUKD2302289)**
Supervised by **AP Dr. Norriza Hussin - SEGi University**

---

## What EcoCode Does

You paste or upload a Python file. EcoCode:

1. Scans the code structure without running it (static analysis)
2. Runs the code safely in isolation and measures CPU, memory, and time (dynamic profiling)
3. Calculates the carbon footprint using Malaysia's electricity grid standard
4. Gives you a score from 0 to 100
5. Shows you exactly which lines are inefficient and how to fix each one
6. Visualises the carbon output as an animated city air-pollution scene

---

## System Requirements

- Python 3.11 or higher
- Node.js 18 or higher
- A Firebase account (free)
- A Google Gemini API key (free - no billing required)
- Visual Studio Code (for the extension)

---

## Project Structure
```bash
ecocode/
├── backend/ Python FastAPI backend
├── frontend/ React web application
├── ecocode-vscode/ VS Code extension
├── demo_files/ Sample Python files for testing
├── PRD.md Product Requirements Document
├── ARCHITECTURE.md System architecture reference
├── AI_RULES.md Developer contribution guidelines
└── PLAN.md Sprint development plan
```


---

## Setup Guide

### Step 1 - Firebase

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project named `ecocode`
3. Enable **Email/Password** authentication under Authentication > Sign-in method
4. Create a **Firestore Database** in Test Mode (choose the Southeast Asia region)
5. Under Project Settings > Your Apps, register a **Web App** and copy the config values
6. Under Project Settings > Service Accounts, click **Generate New Private Key**
   and download the JSON file

### Step 2 - Backend environment file

Create a file called `.env` inside the `backend/` folder:
```bash
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\nyour-key\n-----END RSA PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
ALLOWED_ORIGIN=http://localhost:5173
EXTENSION_API_KEY=paste-a-random-string-here
```
To generate the `EXTENSION_API_KEY`, run this in any terminal:
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

The `FIREBASE_PRIVATE_KEY` must be copied exactly from the downloaded JSON file,
keeping the `\n` characters as literal backslash-n, not actual line breaks.
Only this field needs to be wrapped in double quotes.

### Step 3 - Frontend environment file

Create a file called `.env` inside the `frontend/` folder:
```bash
VITE_API_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=your-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_GEMINI_API_KEY=your-gemini-api-key
```

To get a free Gemini API key, visit [aistudio.google.com](https://aistudio.google.com),
sign in with any Google account, and click **Get API Key**.

### Step 4 - Install and run the backend

Open a terminal and run:

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac or Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

When you see `Uvicorn running on http://127.0.0.1:8000`, the backend is ready.

You can verify it is working by opening:
`http://localhost:8000/health`

It should return: `{"status": "ok", "service": "EcoCode API v2.0"}`

### Step 5 - Install and run the frontend

Open a second terminal and run:

```bash
cd frontend
npm install
npm run dev
```

The website will be available at `http://localhost:5173`

### Step 6 - Install the VS Code extension (optional)

```bash
cd ecocode-vscode
npm install -g @vscode/vsce
vsce package --no-dependencies
code --install-extension ecocode-1.0.0.vsix
```

After installing, restart VS Code, then open any Python file and press
`Ctrl+Shift+P` and search for **EcoCode: Configure Settings**.

Set these two values:
- `ecocode.apiKey` - paste the same value as `EXTENSION_API_KEY` in your backend `.env`
- `ecocode.apiUrl` - `http://localhost:8000`

Save a Python file to trigger the first analysis.

---

## Running Both Servers (Quick Reference)

Every time you open VS Code to work on EcoCode, run both of these:

**Terminal 1 - Frontend**
```bash
cd frontend
npm run dev
```

**Terminal 2 - Backend**
```bash
cd backend
venv\Scripts\activate
uvicorn main:app --reload --port 8000
```

---

## Testing the System

Use the files in the `demo_files/` folder:

- `bad_code.py` - contains all seven detectable energy-inefficiency patterns
- `fixed_code.py` - the same program refactored using EcoCode's recommendations

Upload `bad_code.py` first. You should see a score around 30 to 45 out of 100
with seven patterns detected and heavy smog in the visualiser.

Then upload `fixed_code.py`. The score should jump above 85, zero patterns
detected, and the visualiser should show clean air.

---

## Analysis Pipeline Overview

Every code submission passes through four stages:

| Stage | What it does |
|---|---|
| Static Analysis | Reads code structure using Python's AST module. Finds 7 energy-smell patterns without executing the code. |
| Dynamic Profiling | Runs the code in an isolated subprocess. Captures CPU%, peak memory, and execution time. Kills the process after 10 seconds. |
| Carbon Calculation | Applies the Green Software Foundation SCI formula using Malaysia's grid factor of 774 gCO2/kWh (Suruhanjaya Tenaga, 2022). |
| Recommendation Engine | Maps each pattern to a peer-reviewed green alternative. Computes an efficiency score from 0 to 100. |

---

## Carbon Footprint Formula

C = E x I x PUE

- C = Carbon in grams of CO2 equivalent
- E = Energy in kWh = (device watts x seconds) / 3,600,000
- I = Grid carbon intensity = 774 gCO2/kWh (Malaysia Peninsular, Suruhanjaya Tenaga 2022)
- PUE = Power Usage Effectiveness
- Laptop: 1.0 | Desktop: 1.1 | Server: 1.5


---

## Security Notes

- All Firebase credentials are stored in `.env` files that are never committed to version control
- User-submitted code is never stored in the database - only analysis metrics are saved
- Code runs in an isolated subprocess with a 10-second timeout and no network access
- The `/analyze` endpoint is rate-limited to 10 requests per minute per IP address
- The VS Code extension uses a separate static API key, not the Firebase auth flow

---

## Key References

- Felix, P. S., & Mohankumar, M. (2024). IJETT, 72(7). DOI: 10.14445/22315381/IJETT-V72I7P137
- Guldner, A., et al. (2024). Future Generation Computer Systems, 155. DOI: 10.1016/j.future.2024.01.033
- Hassan, H., et al. (2021). Empirical Software Engineering, 26(4). DOI: 10.1007/s10664-021-09972-8
- IEA (2023). Electricity Grids and Secure Energy Transitions.
- Pinto, G., et al. (2017). IEEE Software, 34(5). DOI: 10.1109/MS.2017.3124465
- Green Software Foundation (2023). SCI Specification. https://sci.greensoftware.foundation
- Suruhanjaya Tenaga (2024). Grid Emission Factor Malaysia 2022-2024 (Provisional).

---

## Built With

React 18, Vite, Tailwind CSS, Three.js, Framer Motion, FastAPI, Python 3.11,
psutil, tracemalloc, Firebase Authentication, Cloud Firestore, jsPDF,
CodeMirror 6, Google Gemini 2.5 Flash, VS Code Extension API

---

*EcoCode - 2026*
