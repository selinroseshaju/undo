# UNDO – AI Personalized Healthcare & Lifestyle Companion

> **"Your Health. Your Limits. Your Way."**

UNDO is a full-stack, adaptive healthcare & lifestyle companion built with **React + TypeScript + Tailwind CSS + Framer Motion** and **Python FastAPI + SQLAlchemy** (supporting **PostgreSQL** or zero-config **SQLite**).

## Key Features
1. **AI Disease & Diagnosis Recognition** — Upload PDF/JPG/PNG diagnosis sheets, prescriptions, lab reports, or discharge summaries (browser Tesseract.js OCR + PDF extraction + optional Gemini/OpenAI LLM extraction with consent) or enter conditions manually with plain-English explanations.
2. **Personalized Exercise Planner ("MY BODY, MY WORKOUT")** — Physical capability screening across 8 ability questions, 12 exercise categories, 10 specialized population categories, and transparent Compendium MET calorie-range calculations with automatic safe alternatives.
3. **AI Food & Diet Analyzer ("CAN I EAT THIS?")** — Personalized **GREEN / YELLOW / RED** food ratings (including Indian staples like Idli, Dosa, Puttu, Rice, Chapati, Dal, Fish, Eggs) plus a flexible schedule-aware Diet Planner.
4. **Daily Health Routine** — Combines meals, movement, hydration, medications, and rest around your work hours with guilt-free skip, reschedule, pause, and easier-option swaps.
5. **Doctor Appointments & Medication Reminders** — Appointment calendar with follow-ups and clinician-locked medication tracking.
6. **UNDO AI Assistant** — Syncs with your complete profile, detects emergency red flags deterministically, and dynamically adapts your plan when you report knee pain or limited time.
7. **UNDO Health History** — One-click undo for lifestyle/exercise preferences paired with a non-destructive, verified audit trail for clinical records.

## Running Locally (VS Code)

### Option 1: One-Command PowerShell Launcher
```powershell
.\start_undo.ps1
```

### Option 2: Separate Terminals
**Backend (FastAPI on port 8000):**
```powershell
cd backend
python -m uvicorn main:app --reload --port 8000
```

**Frontend (Vite on port 5173):**
```powershell
cd frontend
npm.cmd run dev
```

Open **http://localhost:5173** in your browser.

### Optional PostgreSQL & External LLM Keys
- Copy `backend/.env.example` to `backend/.env` or run `docker compose up -d` for PostgreSQL.
- Add a Gemini or OpenAI API key inside **Settings & Privacy** (with explicit consent) or continue in **Local Clinical Engine / Hackathon Demo Mode** with 5 pre-seeded synthetic patients.
