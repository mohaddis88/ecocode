# PRD.md - EcoCode: Product Requirements Document
**Version:** 2.0 (FYP-2) | **Author:** Alamin Mohaddis Hasan (SUKD2302289)
**Supervisor:** AP Dr. Norriza Hussin - SEGi University | **Updated:** April 2026

---

## 1. Product Overview

**EcoCode** is a web-based, energy-efficient code analysis system that enables developers to measure, understand, and reduce the environmental footprint of their Python source code. It combines static AST parsing, dynamic runtime profiling, a rule-based recommendation engine, and a live CO₂ visualizer - giving developers a complete picture of how their code impacts the planet.

> **Mission:** "Making green coding as normal as fixing a bug."

**Target Users:** Python developers, data scientists, vibe coders, CS students, and academic evaluators.

---

## 2. Problem Statement

The digital technology industry consumed **2.1% of global electricity in 2023**, with major tech companies seeing a **150% rise in indirect carbon emissions** from 2020–2023 (ITU, 2025; Reuters, 2025). AI-generated ("vibe coded") software often contains nested loops, redundant calculations, and inefficient structures that waste CPU cycles - and by extension, energy. EcoCode closes that gap.

---

## 3. Success Metrics

| Goal | Metric | Target |
|------|--------|--------|
| Pattern detection | Patterns per submission | ≥ 1 per inefficient file |
| Recommendations | Coverage | 100% of detected patterns |
| Runtime accuracy | CPU/RAM vs baseline | Within 5% |
| CO₂ estimation | Formula: IEA SCI standard | Yes |
| Static analysis speed | < 1000 LOC | < 3 seconds |
| Auth | Firebase | 100% |
| Report persistence | Firestore | 100% |

---

## 4. Functional Requirements

| ID | Name | Description |
|----|------|-------------|
| FR01 | User Registration | Email + password via Firebase Auth |
| FR02 | Secure Auth | Auth required before workspace access |
| FR03 | Code Submission | Paste editor + .py file upload + device selector |
| FR04 | Static AST Analysis | Detect: nested loops, redundant calcs, bad list comprehensions, range(len()), string concat in loops, mutable defaults, bare excepts |
| FR05 | Dynamic Profiling | Subprocess execution with timeout, CPU %, peak RAM, execution time |
| FR06 | Recommendation Engine | Per-pattern: name, severity, inefficient snippet, green alternative, % savings, citation |
| FR07 | Carbon Footprint | IEA SCI formula, device-calibrated, car-equivalent output |
| FR08 | Air Pollution Visualizer | Animated skyline with smog density tied to CO₂ score |
| FR09 | Efficiency Score | 0–100 radial gauge based on patterns + runtime |
| FR10 | Report History | Saved to Firestore, accessible on History page |
| FR11 | PDF Export | Downloadable report |
| FR12 | Climate Stats Landing | Animated stats: emissions data, car equivalents, tech impact |

---

## 5. Non-Functional Requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR01 | Analysis speed | < 3s for < 1000 LOC |
| NFR02 | Profiling accuracy | ±5% of psutil baseline |
| NFR03 | Data security | HTTPS, code not stored unless user requests |
| NFR04 | Responsive UI | Mobile + Desktop |
| NFR05 | Input validation | All inputs sanitized, .py only |
| NFR06 | Rate limiting | 10 analysis requests/min/IP |
| NFR07 | Accessibility | WCAG 2.1 AA |

---

## 6. Out of Scope

- Hardware Joule metering
- Automatic code rewriting without consent
- Multi-language support *(see AI_RULES.md for extension path)*
- Enterprise SaaS deployment
- GPU measurement

---

## 7. User Flow

```
/ Landing    →  /auth  →  /workspace  →  /dashboard/:id  →  /history
```

---

## 8. Design Principles

1. Environmental-first aesthetics - dark organic-green theme
2. Data clarity over decoration - every element communicates information
3. Transparency - all recommendations cite scientific basis
4. Progressive disclosure - simple score first, details on demand
