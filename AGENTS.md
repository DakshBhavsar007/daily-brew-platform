# AGENTS.md — Daily Brew Platform

Instructions and guardrails for AI coding agents working in this repository.
Project-specific guidance also lives in `.agent/skills/daily-brew-platform/SKILL.md`.

## 1. Project Scope

Daily Brew Platform is a Tech Intern take-home assignment for **Daily Brew** (a fictional D2C coffee brand selling cold brew, coffee beans, and instant coffee).

This repository completes all three assignment sections:
1. **Brew Buddy AI (Part B — Mandatory)**: Cost-optimized customer-support assistant over a curated knowledge base, evaluated against the supplied baseline on 15 test cases.
2. **Daily Brew Store (Part A)**: Reusable JSON-driven product page template + date-controlled promotional banner (no checkout/payment flow).
3. **OrderFlow (Part C)**: Internal customer-support order lookup (`order_id`, `customer_phone`, `awb`), newest-first order history, delayed-shipment & multi-open-ticket flags, and editable status-based reply drafts.

## 2. Repository Structure

- `frontend/` — React + TypeScript + Vite + Tailwind CSS (`src/styles/tokens.css`, `src/api/`, `src/components/`, `src/pages/`).
- `backend/` — Python 3.13 + FastAPI (`app/main.py`, `app/config.py`, `app/routers/`, `app/services/`, `app/schemas/`, `tests/`), managed with `uv`.
- `data/` — Shared datasets (knowledge base, supplied + generated CSVs). Keep original supplied records intact.
- `docs/` — Assignment reference notes and technical documentation.
- `ai-logs/` — Genuine exported AI session transcripts.
- `AI_NOTES.md` — Real AI mistakes/sub-optimal suggestions caught and real human overrides made during development.

## 3. Core Engineering Rules

- **Inspect before editing**: Read target files before modifying them; make the smallest targeted change.
- **No unnecessary complexity**: Do not introduce databases, ORMs, state libraries, or wrapper frameworks without a concrete need.
- **Preserve supplied assignment data**:
  - Keep the 5 supplied Brew Buddy KB entries (`kb-001` through `kb-005`) and safety rules unchanged in meaning.
  - Preserve the supplied `baseline.py` behavior separately from the optimized version.
  - Preserve the supplied `orders.csv` and `tickets.csv` rows and exact column headers. Never silently substitute `created_at` for `shipped_at` without explicitly documenting the assumption.
- **Separation of concerns**: Keep business logic (retrieval, cost calculation, delay flags, reply drafting) in pure, testable service functions separate from FastAPI routes and React UI components.
- **Security & secrets**: Never commit `.env` files, real API keys, or authorization headers. Keep placeholders only in `.env.example`.

## 4. Visual & UX Rules (Daily Brew Store & OrderFlow)

- Follow the warm editorial coffee-commerce tokens defined in `SKILL.md` (`#241914` espresso, `#493329` coffee brown, `#F7F3EC` warm cream, `#FFFEFB` paper white, `#8A7B70` muted taupe, `#B96F45` terracotta).
- Avoid generic AI templates: no neon gradients, glassmorphism, floating blobs, emojis as UI icons, or repetitive 3-card feature grids.
- Support mobile-first responsive layouts starting at `375px` width with zero horizontal overflow.
- Handle loading, empty, and error states explicitly.

## 5. Testing, Verification & Honesty

- Run relevant tests after every implementation step (`uv run pytest` for backend; `tsc --noEmit`, build, and UI tests for frontend).
- Never claim tests pass, measurements succeeded, or numbers improved unless actually executed and observed.
- Never fabricate token counts, costs, latencies, or AI session logs.
- Record real mistakes and architectural decisions honestly in `AI_NOTES.md`.

## 6. Local Commands

- **Backend**:
  - `cd backend`
  - `uv sync`
  - `uv run uvicorn app.main:app --reload --port 8000`
  - `uv run pytest`
- **Frontend**:
  - `cd frontend`
  - `npm install`
  - `npm run dev`
  - `npx tsc --noEmit`
  - `npm run build`
