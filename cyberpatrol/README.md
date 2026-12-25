<p align="center">
  <img src="assets/hero_banner.png" alt="SENTINEL-NCRP — Agentic AI for Cyber Patrolling, TN Police Hackathon 2026" width="100%">
</p>

<h1 align="center">SENTINEL-NCRP</h1>
<p align="center"><b>Agentic AI for Cyber Patrolling &amp; Digital Intelligence</b> — built for the TN Police Hackathon 2026, Tamil Nadu Police Cyber Crime Wing</p>

<p align="center">
  <a href="#problem-statement">Problem</a> ·
  <a href="#our-solution">Solution</a> ·
  <a href="#key-differentiators">Differentiators</a> ·
  <a href="#technical-architecture">Architecture</a> ·
  <a href="#working-demo">Demo</a> ·
  <a href="#prerequisites">Prerequisites</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#design">Design</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#documentation">Docs</a> ·
  <a href="#known-limitations">Limitations</a> ·
  <a href="#license">License</a>
</p>

---

## Problem Statement

Tamil Nadu's Cyber Crime Wing receives a high daily volume of [National Cybercrime Reporting Portal (NCRP)](https://cybercrime.gov.in/) complaints. Per the hackathon's own requirement document, officers need a **locally-deployable agentic AI system** that, for every complaint:

1. Extracts cyber indicators (UPI IDs, phone numbers, bank accounts, IFSC codes, domains, social handles) from free-text complaints.
2. Correlates suspect domains/accounts against blacklists, including fuzzy look-alike detection (typosquats of trusted brands).
3. Scores payment/website risk using a **configurable**, explainable rules engine — not an opaque ML score.
4. Classifies fraud type with an AI suggestion that is always labeled as such, never presented as fact.
5. Drafts [Section 79(3)(b)](https://www.meity.gov.in/) IT Act takedown notices and [Section 63](https://www.indiacode.nic.in/) Bharatiya Sakshya Adhiniyam evidence certificates — as drafts, never auto-filed.

The one requirement that overrides all of the above: **mandatory human-in-the-loop verification.** No AI output in this system is ever presented as a finished fact — every indicator, score, and classification is explicitly marked AI-suggested until an officer confirms it.

## Our Solution

SENTINEL-NCRP is a **local-first** officer workbench: a React/TypeScript frontend backed by a Python pipeline that runs entirely offline by default, with an optional LLM layer as *additive* confidence — never a hard dependency. A complaint comes in, the pipeline extracts and scores it in milliseconds with zero network calls, and an officer reviews, confirms, or overrides every AI suggestion before anything becomes a record.

<p align="center">
  <img src="assets/screenshot_dashboard.png" alt="Triage Dashboard — real screenshot of the running app" width="100%">
  <br><sub>Real screenshot — Triage Dashboard, showing live backend data: batch stats, Rule/LLM method badges, and per-complaint Golden-Hour countdown badges.</sub>
</p>

## Key Differentiators

Detailed reasoning for each of these lives in [`PROTOTYPE_UNIQUES.md`](PROTOTYPE_UNIQUES.md). In short:

| # | Differentiator | Why it matters |
|---|---|---|
| 1 | **Section 63 BSA certificates, not Section 65B** | Most teams will cite the repealed Evidence Act section. This project cites current law. |
| 2 | **Adversarial self-critique pass** ([`self_critique.py`](self_critique.py)) | A second, independent rule-based pass argues *against* the primary classification before a human ever sees it — "what would make this wrong?" |
| 3 | **Cross-batch fraud-ring correlation** ([`fraud_ring.py`](fraud_ring.py)) | Correlates shared indicators across the *entire day's batch*, not just within one complaint — union-find over UPI/phone/bank/domain edges. |
| 4 | **Jurisdiction & Multi-State Fund-Trail Flagging** ([`jurisdiction.py`](jurisdiction.py)) | NCRP already auto-assigns jurisdiction by address — this instead flags the real, documented gap: inter-state coordination once a mule-account trail crosses a state line ([Rajya Sabha reply](https://www.mha.gov.in/MHA1/Par2017/pdfs/par2022-pdfs/RS06042022/3908.pdf)). |
| 5 | **1930 Golden-Hour fund-freeze countdown** ([`golden_hour.py`](golden_hour.py)) | Turns the publicized ~70–80%-within-the-first-hour fund-freeze success rate into a live per-complaint countdown, not a buried timestamp. |
| 6 | **Live, officer-configurable risk weights** ([`/api/config`](api/main.py)) | The spec explicitly requires scoring to be "configurable by the Cyber Crime Wing." Admin Settings exposes real sliders wired to the real `RED_FLAG_WEIGHTS` dict — moving one measurably changes the next complaint's score. |
| 7 | **Sahyog-compatible export, scoped honestly** | Exports match the field format MHA/I4C's Sahyog portal nodal officers already submit — but given the portal's [ongoing legal scrutiny](https://thewire.in/), this *never* claims submission automation. |
| 8 | **Bilingual UI (EN / தமிழ்), not bilingual extraction** | UI chrome is translated; raw complaint text and officer notes are never machine-translated, preserving evidentiary fidelity. |

## Technical Architecture

<p align="center">
  <img src="assets/architecture_diagram.png" alt="SENTINEL-NCRP technical architecture diagram" width="100%">
</p>

**Three layers, one honesty principle carried through all of them:** an AI/automation failure degrades visibly, it never fails silently.

- **Python pipeline** (`extractor.py` → `risk_scoring.py` → `blacklist_check.py` → `classification.py` → `self_critique.py` → `fraud_ring.py` → `jurisdiction.py` → `golden_hour.py`) — pure standard library except the two new modules' math; zero third-party runtime dependencies in the detection logic itself. Every module has its own test file under [`tests/`](tests/).
- **`api/main.py`** — a thin [FastAPI](https://fastapi.tiangolo.com/) wrapper. It imports the pipeline modules directly and reshapes their output into JSON; it does not reimplement any detection or scoring logic. Endpoints: `/api/complaints`, `/api/complaints/{id}`, `/api/search`, `/api/system-health`, `/api/stats/overview`, `/api/config` (+ `/api/config/weights` for live tuning), `/api/audit-log`, `/api/complaints/{id}/confirm`.
- **React + TypeScript frontend** (`frontend/`) — Vite, Tailwind v4 (CSS-first `@theme` tokens matching the TN Police navy/gold/crimson palette), Framer Motion (animation on every page), React Router, Recharts. `src/lib/api.ts`'s `safeFetch` degrades to local mock data with a visible "degraded" banner if the backend is unreachable — the same fallback-and-say-so principle `classification.py` already uses for LLM failures, applied one layer up.

## Working Demo

All screenshots below are **real captures of the running application** (Playwright, headless Chromium) hitting the live FastAPI backend over real fixture data — not mockups.

<table>
<tr>
<td width="50%"><img src="assets/screenshot_complaint_detail.png" alt="Complaint Detail page"></td>
<td width="50%"><img src="assets/screenshot_fraud_ring.png" alt="Fraud-Ring Correlation graph"></td>
</tr>
<tr>
<td align="center"><sub><b>Complaint Detail</b> — extracted indicators, animated risk-flag bars, AI self-critique panel, Golden-Hour box</sub></td>
<td align="center"><sub><b>Fraud-Ring Correlation</b> — cross-batch graph with fund-layering velocity box</sub></td>
</tr>
<tr>
<td width="50%"><img src="assets/screenshot_jurisdiction.png" alt="Jurisdiction & Fund-Trail Flags page"></td>
<td width="50%"><img src="assets/screenshot_admin.png" alt="Admin Settings — live scoring configuration"></td>
</tr>
<tr>
<td align="center"><sub><b>Jurisdiction &amp; Multi-State Fund-Trail Flags</b> — the new, research-grounded page</sub></td>
<td align="center"><sub><b>Admin Settings</b> — live, officer-tunable risk-scoring weights (spec requirement, not a mockup)</sub></td>
</tr>
</table>

**Write-up:** an officer signs in, lands on the Triage Dashboard where every complaint is already extracted, scored, and bucketed (Escalate Now / Queue for Review / Insufficient Signal) by the local rule-based pipeline — no network call required. Opening a complaint shows the AI's indicators and classification clearly marked unverified, next to its own self-critique and a live fund-freeze countdown. Confirming or overriding routes to Case Analysis & Sign-Off, a per-indicator confirm/reject table; signing off unlocks the Legal Document Preview, where an evidence certificate and takedown notice are drafted — never auto-filed — with an optional Sahyog-format export. Fraud-Ring Correlation and Jurisdiction pages surface what a single-complaint view can't: shared infrastructure across the batch, and fund trails about to cross a state line.

> Icon glyphs may render as short text labels in a screenshot taken without outbound internet access (Material Symbols is loaded from Google Fonts); with normal internet access in deployment, icons render as intended.

## Prerequisites

| Tool | Version used in this project | Notes |
|---|---|---|
| [Python](https://www.python.org/) | ≥ 3.10 | Standard library only for the detection pipeline; `fastapi`/`uvicorn` for the API layer |
| [Node.js](https://nodejs.org/) | 22.x (npm 10.x) | For the Vite/React frontend |
| A modern browser | — | Chrome/Edge/Firefox; UI uses CSS custom properties and `prefers-reduced-motion` |
| [git](https://git-scm.com/) | any recent | To clone this repository |

No database, no Docker, no cloud account, and no API key are required to run the full prototype — that's deliberate (see [Design](#design)).

## Getting Started

```bash
git clone <this-repository-url>
cd cyberpatrol

# 1. Backend — install and run the FastAPI wrapper
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000

# 2. Frontend — in a second terminal
cd frontend
npm install
npm run dev
```

Open the printed Vite URL (typically `http://localhost:5173`). The frontend talks to `http://localhost:8000` by default (override with `VITE_API_BASE` in `frontend/.env.local`); if the backend isn't running, every page still works against local mock data with a visible "degraded" banner.

To run the original offline CLI demo (no server at all):

```bash
python demo.py
```

## Design

Full detail in [`UI_UX_PROMPTS.md`](UI_UX_PROMPTS.md) and the Stitch design-system export. Highlights:

- **Palette** — navy `#122B52`, warm gold `#C9A227`, crimson `#8E1F2B` — a close approximation of the Tamil Nadu Police emblem's color direction (not a pixel-extracted match; stated honestly in `UI_UX_PROMPTS.md`).
- **Typography** — IBM Plex Sans for UI chrome, IBM Plex Mono for codes/hashes/numeric data, Noto Sans Tamil for தமிழ் content.
- **The one non-negotiable design rule, carried through every single page:** an AI-generated finding is *visually* distinct from an officer-confirmed one — dashed border + muted badge + "AI-Suggested · Unverified" label, until an action makes it solid, labeled, and timestamped with an officer ID.
- **Motion** — Framer Motion on every page (fade/stagger on mount, hover-lift on interactive cards, a shared `layoutId` underline for active nav/tabs, `AnimatePresence` for collapsible panels and toasts), tuned to the design system's own "no decorative bounce" motion guidance and respecting `prefers-reduced-motion`.
- **Logo** — [`branding/sentinel-ncrp-logo.webp`](branding/sentinel-ncrp-logo.webp), a shield + gold scan-ring mark.

## Project Structure

```
cyberpatrol/
├── extractor.py, risk_scoring.py, blacklist_check.py, classification.py   # Core pipeline (spec floor)
├── self_critique.py, fraud_ring.py, jurisdiction.py, golden_hour.py       # New agentic/research-grounded modules
├── demo.py                                                                # Offline CLI demo, no server needed
├── api/main.py                                                           # FastAPI wrapper (JSON only, no new logic)
├── fixtures/                                                             # Sample + real-dataset-derived complaints, blacklist seed
├── tests/                                                                # 64 pytest tests, one file per module
├── frontend/                                                             # React + TypeScript app (17 pages)
│   └── src/{pages,components,lib,types,i18n}/
├── branding/                                                             # Approved logo asset
├── assets/                                                               # README images (hero, architecture, screenshots)
├── DECISIONS.md, REVIEW_NOTES.md, UNTESTED_CONDITIONS.md                 # Engineering transparency log (see below)
└── PROTOTYPE_UNIQUES.md, UI_UX_PROMPTS.md                                # Strategy + design-prompt docs
```

## Testing

```bash
python -m pytest -q
```

64/64 tests passing — covering DoS-safety regex bounds, extraction edge cases (including a [live-found bug](REVIEW_NOTES.md) fixed this session), risk scoring, blacklist fuzzy-matching, classification fallback behavior, the new self-critique/fraud-ring/jurisdiction/golden-hour modules, and a realistic-data smoke test.

```bash
cd frontend && npm run build   # tsc -b && vite build — typechecks and builds all 17 pages
```

## Documentation

This project keeps an explicit, running engineering-transparency log instead of only a clean final diff — the same discipline [`about_engineering_transparency`](frontend/src/pages/AboutTransparency.tsx) surfaces in-app:

- [`DECISIONS.md`](DECISIONS.md) — every non-obvious architectural/product decision, and why, in the order they were made.
- [`REVIEW_NOTES.md`](REVIEW_NOTES.md) — self-critique passes against the spec, including a section on a real bug a live screenshot caught that unit tests didn't.
- [`UNTESTED_CONDITIONS.md`](UNTESTED_CONDITIONS.md) — explicit, numbered list of assumptions and edge cases not yet verified against real NCRP data.
- [`PROTOTYPE_UNIQUES.md`](PROTOTYPE_UNIQUES.md) — the differentiator strategy in full.

## Known Limitations

Stated here in the open, not just in `UNTESTED_CONDITIONS.md`:

- No LLM is actually wired in — `classify_fraud_type` always runs the rule-based fallback path in this prototype. The System Health chart's rule/LLM mix uses illustrative demo numbers, labeled as such.
- `jurisdiction.py`'s IFSC→state lookup is a 5-entry demo table covering only this project's fixture data, not a general IFSC resolver.
- `golden_hour.py`'s likelihood bands are quoted from public 1930-helpline reporting, not a model trained on this project's own outcome data.
- Officer sessions, the audit log, and live-tuned scoring weights are held in memory only — nothing persists across a backend restart.
- Tamil UI strings are the builder's own translation, not yet reviewed by a native speaker or officer.

## License

Apache-2.0. Built as a hackathon prototype — not an official Tamil Nadu Police product.
