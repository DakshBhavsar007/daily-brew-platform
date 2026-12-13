# Daily Brew Platform

Platform built for the **Daily Brew** Tech Intern take-home assignment, combining a D2C coffee storefront, a cost-optimized AI support assistant, and an internal customer-support order tool.

## Project Status

- **Foundation**: FastAPI backend (`uv`), React + TypeScript + Vite + Tailwind CSS v4 frontend, design tokens, and health check (`/api/health`).
- **Daily Brew Store (Part A — Implemented)**:
  - Reusable JSON-driven product page template (`ProductDetailTemplate`) loading `frontend/src/data/products/*.json` (`classic-cold-brew.json` and `hazelnut-cold-brew.json`) via Vite `import.meta.glob` and strict runtime validation.
  - Date-controlled promotional banner (`frontend/src/data/promoOffer.json` + `evaluatePromoOffer`) with explicit ISO-8601 timezone checks and safe fallback on invalid configs.
  - Responsive storefront routes (`/store`, `/store/:slug`) with bag quantity preview (no checkout/payment flow).
- **Brew Buddy AI (Part B — Implemented)**:
  - Structured knowledge base in `data/kb/` preserving the 5 supplied entries (`kb-001`–`kb-005`) plus 13 added Daily Brew entries (`kb-006`–`kb-018`).
  - Preserved baseline (`docs/supplied/baseline_from_pdf.py` + `backend/app/services/brew_buddy/baseline.py`) and separate BM25-retrieved optimized path (`backend/app/services/brew_buddy/optimized.py`).
  - Pluggable Gemini / Groq HTTP client (`backend/app/services/llm/`), 15-question evaluation dataset & runner (`backend/evals/`), and responsive customer chat UI (`/brew-buddy`).
  - *Live LLM evaluation*: Executed on `gemini` / `gemini-3.5-flash-lite` (`15/15` Baseline & `15/15` Optimized completed; INR cost & manual quality grading pending).
- **OrderFlow (Part C — Implemented)**:
  - Preserves original supplied CSV rows untouched (`data/supplied/orders.csv`, `data/supplied/tickets.csv`, `data/tickets.csv`).
  - Reproducibly generates 1,000 additional orders (`DB20001`–`DB21000`, seed `20261213`) into `data/orders.csv` with separate generated shipment timestamps in `data/generated/shipment_events.csv`.
  - In-memory hash/sorted-bucket search (`phone`, `order_id`, `awb`, newest-first), delayed-shipment (`>7d` genuine `shipped_at`) & multiple-open-ticket flags, editable status-based reply drafts, and internal ops UI (`/orderflow`).

## Repository Structure

```text
daily-brew-platform/
├── .agent/skills/daily-brew-platform/SKILL.md
├── AGENTS.md
├── AI_NOTES.md
├── README.md
├── .env.example
├── .gitignore
├── ai-logs/               # Exported genuine Antigravity session transcripts
├── data/                  # Shared datasets (KB JSONs + supplied/generated CSVs)
├── docs/                  # Assignment reference notes and submission checklist
├── backend/               # FastAPI service (managed with uv)
└── frontend/              # React + TypeScript + Vite + Tailwind CSS
```

## Quick Start (< 5 Minutes)

### Prerequisites
- Python 3.13+ and `uv`
- Node.js 20+ and `npm`

### Key Dependencies
- **Backend (`backend/pyproject.toml`)**: `fastapi`, `uvicorn[standard]`, `pydantic-settings`, and `httpx` (used for Gemini/Groq API requests with explicit timeouts); `pytest` in `dev`. Pure-Python Okapi BM25 and standard-library `csv`/`json` avoid heavy ML or database dependencies.
- **Frontend (`frontend/package.json`)**: `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, and `typescript`; `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, and `jsdom` for tests.

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and add a Gemini or Groq API key when running live Brew Buddy chats or benchmarks:

```bash
cp .env.example .env
```

Key environment variables:
- `LLM_PROVIDER`: `gemini` (default) or `groq`
- `GEMINI_API_KEY` / `GEMINI_MODEL` (default `gemini-3.5-flash-lite`)
- `GROQ_API_KEY` / `GROQ_MODEL` (default `llama-3.1-8b-instant`)
- `LLM_INPUT_PRICE_PER_M_USD`, `LLM_OUTPUT_PRICE_PER_M_USD`, `USD_TO_INR`, `LLM_PRICING_SOURCE`, `LLM_PRICING_DATE`: Optional pricing metadata used by `evals/run_eval.py` to compute ₹ cost per 1,000 queries.

*(The `/api/health` check, `/api/brew-buddy/kb`, `/api/brew-buddy/evaluation`, and all unit tests run without an API key.)*

### 2. Run the Backend (`FastAPI` + `Uvicorn`)

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Health check: `http://127.0.0.1:8000/api/health`

### 3. Run the Frontend (`React` + `Vite`)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open: `http://localhost:5173`

## Brew Buddy AI (Part B) Architecture

### Knowledge Base (`data/kb/`)
- [`data/kb/01_supplied_kb.json`](./data/kb/01_supplied_kb.json): Contains the exact 5 supplied entries (`kb-001` through `kb-005`) unchanged in text/meaning.
- [`data/kb/02_extended_kb.json`](./data/kb/02_extended_kb.json): Contains 13 additional fictional Daily Brew support entries (`kb-006` through `kb-018`) covering shelf life, product variants, ingredients/allergens, serving guides, shipping fees/COD, damaged-order refunds, payments, and repeat/bulk ordering.

### Baseline vs. Optimized Paths
- **Baseline (`backend/app/services/brew_buddy/baseline.py`)**: Preserves the supplied PDF prompt and behavior ([`docs/supplied/baseline_from_pdf.py`](./docs/supplied/baseline_from_pdf.py)), injecting all 18 KB entries into every LLM call.
- **Optimized (`backend/app/services/brew_buddy/optimized.py`)**: Uses a zero-dependency pure-Python **Okapi BM25** retriever (`retriever.py`) with lightweight Hinglish query normalization (`kitne din chalega`, `ghar pe kaise banayein`, etc.), relative score pruning (`top_k=3`, never padding unrelated entries), strict medical/order-handoff rules, and `<customer_message>` prompt-injection isolation.

### Running the 15-Question Evaluation

Inspect local BM25 retrieval and prompt sizes without calling an LLM:
```bash
cd backend
uv run python -m evals.run_eval --dry-run-retrieval
```

Verify provider connectivity with a single test call:
```bash
cd backend
uv run python -m evals.run_eval --check-connection
```

Run the live Baseline vs. Optimized comparison (requires a configured `.env` API key; includes automatic `retryDelay` backoff on HTTP 429 free-tier RPM limits):
```bash
cd backend
uv run python -m evals.run_eval --delay-seconds 0.5
```

#### Measured Evaluation Results

Executed live against `gemini` (`gemini-3.5-flash-lite`) on `2026-12-13T13:51:12Z` across all 15 questions in [`backend/evals/questions.json`](./backend/evals/questions.json). Full raw records are saved in [`backend/evals/results/latest_eval.json`](./backend/evals/results/latest_eval.json), summary metrics in [`backend/evals/results/latest_eval.md`](./backend/evals/results/latest_eval.md), and the detailed 30-response grading review in [`backend/evals/results/latest_eval_review.md`](./backend/evals/results/latest_eval_review.md).

| Version | Completed | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) | Good answers (out of 15) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 15/15 | 1397.67 | 36.27 | Pending | 1.088 | Awaiting human approval (draft: 14/15 Good, 1 Partially Good) |
| Optimized (BM25) | 15/15 | 335.47 | 53.73 | Pending | 1.172 | Awaiting human approval (draft: 12/15 Good, 3 Partially Good) |

- **Observed token efficiency**: Average input tokens dropped from `1397.67` to `335.47` (**76.0% reduction**), and total tokens dropped from `1433.93` to `389.20` (**72.9% reduction**).
- **Observed quality review (awaiting human approval)**: While BM25 retrieved the expected KB entries on all 15 questions with zero failures, provisional review found **12/15 Good** (3 Partially Good) for Optimized vs **14/15 Good** (1 Partially Good) for Baseline because `gemini-3.5-flash-lite` answered two English questions (`q-12`, `q-14`) in Hinglish and mentioned `"cafe queries"` in `q-03`.
- **Pending fields**: `Est. cost per 1,000 questions (₹)` remains `Pending` until `LLM_INPUT_PRICE_PER_M_USD` and `LLM_OUTPUT_PRICE_PER_M_USD` are configured in `.env`, and final `Good answers (out of 15)` scores await human sign-off on [`backend/evals/results/latest_eval_review.md`](./backend/evals/results/latest_eval_review.md).

### Known Limitations (Brew Buddy)
- **Cost & manual quality scoring pending**: Provider-reported token counts and latencies are measured, while INR cost calculation (needs verified per-million pricing env vars) and manual `good_answers` grading against `expected.md` remain pending.
- **Single-turn API requests**: Each `/api/brew-buddy/chat` request evaluates the current customer message independently without server-side conversation memory.
- **Keyword/Hinglish boundaries**: Pure BM25 with a curated Hinglish synonym dictionary avoids heavy embedding dependencies, but unusual transliterations or unseen slang outside the dictionary can fall back to support handoff.
- **Sample policies**: Operational rules added in `kb-006`–`kb-018` (e.g., 60-day sealed cold brew shelf life, ₹499 free shipping threshold, 48-hour damage claim window) are clearly marked sample company policies created for this exercise.

## Daily Brew Store (Part A) Architecture

### JSON-Driven Product Pages
- Product entries live under [`frontend/src/data/products/`](./frontend/src/data/products/) (`classic-cold-brew.json`, `hazelnut-cold-brew.json`).
- [`frontend/src/utils/productCatalog.ts`](./frontend/src/utils/productCatalog.ts) discovers all `.json` product files via `import.meta.glob`, validates required schema fields (`parseProductData`), and passes the selected product to one reusable [`ProductDetailTemplate`](./frontend/src/components/store/ProductDetailTemplate.tsx). Adding a third product requires dropping a third valid JSON file with no JSX duplication.
- **Classic Cold Brew**: `200 ml × 6 pack`, selling price `₹540`, MRP `₹600` (`Save ₹60 · 10% off`), 3 benefits, ingredients, serving steps, 4 FAQs, and clearly labeled illustrative review placeholders.
- **Hazelnut Cold Brew**: Uses the same template and KB-consistent specs (`200 ml × 6 pack`, natural hazelnut flavoring, no added sugar/dairy, 150 mg caffeine). Because the assignment brief did not specify a price or MRP for Hazelnut Cold Brew, `price` and `mrp` remain `null` and the UI displays *"Pricing pending in catalog"* rather than inventing rupee figures.
- **Product Imagery**: No real photography assets were supplied in the assignment, so [`ProductVisual`](./frontend/src/components/store/ProductVisual.tsx) renders an explicitly labeled illustrative SVG bottle-pack visual (`4:3` aspect ratio).

### Promotional Banner Date Logic
- Offer configuration is stored in [`frontend/src/data/promoOffer.json`](./frontend/src/data/promoOffer.json) (`enabled`, `title`, `description`, optional `couponCode`, `startDate`, `endDate`).
- [`evaluatePromoOffer`](./frontend/src/utils/promo.ts) requires explicit ISO-8601 timestamps with timezone offsets (e.g. `+05:30`) and evaluates `startMs <= nowMs <= endMs` against the browser's current `new Date()` (with an injectable `now` parameter for deterministic unit tests).
- Disabled, upcoming, expired, missing, or malformed configurations hide the banner safely, and invalid configs log a developer-visible error via `console.error`.

## OrderFlow (Part C) Architecture

### Dataset Source & Reproducible Generation
- **Supplied datasets preserved verbatim**: [`data/supplied/orders.csv`](./data/supplied/orders.csv) (4 rows, exact 10 original columns) and [`data/supplied/tickets.csv`](./data/supplied/tickets.csv) / [`data/tickets.csv`](./data/tickets.csv) (2 rows, exact 6 original columns).
- **Generated 1,000 orders**: [`backend/app/services/orderflow/seed_orders.py`](./backend/app/services/orderflow/seed_orders.py) uses fixed seed `20261213` to append `DB20001`–`DB21000` (`1,004` total orders in [`data/orders.csv`](./data/orders.csv), preserving the original 10-column schema) and writes generated `shipped_at` timestamps only for generated dispatched orders to [`data/generated/shipment_events.csv`](./data/generated/shipment_events.csv).
- Regenerate deterministically anytime from `backend/`:
  ```bash
  uv run python -m app.services.orderflow.seed_orders
  ```

### Search, Ticket Matching & Suggested Replies
- **How to use OrderFlow**: Start both backend and frontend servers and open `http://localhost:5173/orderflow` (API endpoints live under `/api/orderflow/overview`, `/api/orderflow/search`, `/api/orderflow/tickets`, and `/api/orderflow/suggested-reply`).
- **Search (`search.py`)**: Exact `order_id` and `awb` lookups resolve in `O(1)` via normalized hash maps (`orders_by_id`, `orders_by_awb`), and exact `customer_phone` lookups return that customer's pre-sorted `orders_by_phone` list newest-first. Partial case-insensitive queries match across phone, order ID, and AWB, returning all matching orders sorted newest-first.
- **Ticket workflow (`orderflow.py`, `TicketWorkflowPanel.tsx`)**: Lists open tickets alongside the customer's latest order (`orders_by_phone[phone][0]`) and generates a grounded, editable reply tailored to `packed`, `shipped`, `delivered`, or `returned` without ever inventing tracking details or claiming messages were sent.

### Operational Flags & Shipment Timestamp Limitation
- **Delayed shipment (`flags.py`)**: Flags `shipped` orders where `reference_time - shipped_at > 7 days`.
  - **Important schema limitation**: The supplied `orders.csv` schema from the assignment PDF has only `created_at` and **no `shipped_at` column**. Per project rules, OrderFlow **never** falls back to `created_at` as a proxy for shipment date. Supplied shipped orders (such as `DB10231`) have `shipped_at = None`, do not trigger false delay warnings, and display *"Ship date unavailable"*.
- **Multiple open tickets**: Flags customers with `open_ticket_count > 1`. (The 2 supplied tickets `T501` and `T502` belong to 2 distinct customers, so `0` customers trigger this in the static sample CSV; behavior is verified in unit and UI tests.)

### Scaling to 100,000 (1 Lakh) Orders
*Note: The statements below describe algorithmic complexity and indexing architecture rather than measured 100k benchmarks (no 100k stress test was run).*
- Re-reading and parsing a 100,000-row CSV per HTTP request (`O(N)` disk I/O + string parsing) degrades response latency and breaks down once concurrent writes or updates occur.
- With the current startup-loaded in-memory hash maps (`orders_by_id`, `orders_by_awb`, `orders_by_phone`), exact lookups remain `O(1)`, though partial substring scans still traverse `O(N)` records in memory.
- For production persistence at 100,000+ orders, migrating CSV files to **SQLite** or **PostgreSQL** with B-tree indexes removes full-table scans:
  - `UNIQUE INDEX idx_orders_order_id ON orders(order_id)` — `O(log N)` exact order lookup.
  - `INDEX idx_orders_awb ON orders(awb)` — `O(log N)` AWB lookup.
  - Composite `INDEX idx_orders_phone_created_at ON orders(customer_phone, created_at DESC)` — locates a customer's orders and returns them pre-sorted newest-first in a single index range scan.
  - `INDEX idx_tickets_phone_status ON tickets(customer_phone, status)` — fast open-ticket counts per customer.
  - For partial/suffix phone or ID search without scanning, prefix indexing (`LIKE 'prefix%'`), reversed-phone columns, or trigram/FTS indexes would handle substring queries efficiently.

## Known Limitations & Next-Week Roadmap

### Known Limitations Across Modules
- **Daily Brew Store**: Uses illustrative SVG packaging visuals (no product photography supplied), keeps Hazelnut Cold Brew pricing as *"Pricing pending in catalog"* rather than inventing prices absent from the brief, and marks sample reviews as illustrative placeholders.
- **Brew Buddy AI**: Token counts and latencies were measured on `gemini-3.5-flash-lite` (`15/15`), while verified ₹ cost metadata and manual 15-question quality scoring remain pending; chat requests are single-turn; retrieval relies on pure BM25 with a curated Hinglish synonym dictionary.
- **OrderFlow**: Supplied `orders.csv` omits `shipped_at`, so supplied shipped orders (`DB10231`) do not emit false delay warnings; the 2 supplied tickets belong to distinct customers (`0` multi-ticket customers in static CSV); draft replies are not auto-sent via WhatsApp/email.

### What We Would Do Next With Another Week
1. **Complete & track live Brew Buddy evaluation**: Finalize human quality grading (`latest_eval_review.md`), add verified ₹ pricing metadata, test Groq side-by-side, and test Baseline toggle flows live in browser.
2. **Store enhancements**: Add genuine product photography, multi-region/currency configuration (e.g., Dubai/AED with localized delivery copy per the assignment bonus), and preview/rollback workflow notes for live store releases.
3. **OrderFlow persistence & ops polish**: Migrate CSV storage to SQLite with composite `(customer_phone, created_at DESC)` and `order_id`/`awb` indexes, persist ticket status updates and agent notes, and add pagination/filter presets for delayed shipments.
4. **Expanded cross-browser checks**: Test Brew Buddy `Baseline` mode live in browser, check intermediate `390px`/`768px`/`1024px` viewports directly, and check in Playwright-CI or remote Chrome DevTools (`chrome://inspect/#remote-debugging`).

## Verification Commands & End-to-End Results

### Automated Unit & Build Checks
- **Backend (`cd backend && uv run pytest -q`)**: `38 passed, 1 warning in 4.40s`
- **Frontend tests (`cd frontend && npm test`)**: `Test Files 5 passed (5)`, `Tests 20 passed (20)`
- **TypeScript (`cd frontend && npm run typecheck`)**: Passed (`tsc -b --noEmit`, exit `0`)
- **Production build (`cd frontend && npm run build`)**: Passed (`✓ built in 1.18s`)

### Live End-to-End Verification (`Playwright Chromium`)
Full interactive E2E testing ran against simultaneous local **FastAPI** (`http://127.0.0.1:8000`) and **Vite** (`http://localhost:5173`) dev servers using pre-installed headless **Playwright Chromium (`chromium-1208`)**. *(Chrome DevTools MCP could not attach on this host because `DevToolsActivePort` / `chrome://inspect/#remote-debugging` was unavailable.)* Full details are recorded in [`docs/E2E_TEST_REPORT.md`](./docs/E2E_TEST_REPORT.md).

- **Routes & connectivity**: Direct loads, client navigation, and browser reloads passed for `/`, `/store`, `/store/hazelnut-cold-brew`, `/brew-buddy`, and `/orderflow` with `API connected (development · v0.1.0)`, `200 OK` CORS/API responses, `0` console errors, `0` page errors, and `0` horizontal overflow at `1440px` desktop and `375px` mobile (including the mobile nav drawer).
- **Daily Brew Store**: Verified Classic pricing (`₹540`, `MRP ₹600`), Hazelnut missing-price handling (`"Pricing pending in catalog"`), bag preview add/clear, 4 FAQ toggles, promo coupon copy, and date-bound visibility (`page.clock`: hidden on `2026-11-15`, active on `2026-12-13`, hidden on `2027-01-10`).
- **Brew Buddy AI (`Optimized (BM25)` only)**: Verified live Gemini responses for the English storage chip (`kb-001`), Hinglish query (`kb-006`, `kb-001`), off-topic IPL redirect (`None matched`), loading indicator, and aborted-request error + `Retry message` recovery.
  - **Not tested in live browser**: Switching to **Baseline (`Full KB`)** mode was not live-tested in Chromium (covered by backend unit tests and the CLI 15-question eval).
- **OrderFlow**: Verified `T501`/`T502` open tickets, `DB10231` lookup with honest `"Ship date unavailable"`, seeded delayed shipment (`DB20730`), newest-first phone lookup (`9876500011` → `DB10233` then `DB10231`), empty state (`UNKNOWN99999`), editable/resettable reply drafts, and HTTP `500` search error + `Retry search` recovery.
- **Fixes verified cleanly in E2E re-run**: Replaced stale landing-page subtitle, updated Brew Buddy's first suggested prompt to avoid a `kb-006`/`kb-001` BM25 phrasing collision without altering BM25, added `whitespace-nowrap` to OrderFlow's `Draft reply` button, and increased ticket draft textareas to `rows={6}` to prevent clipping.

## Documentation & Submission Artifacts

- [AGENTS.md](./AGENTS.md) — AI collaboration rules and project conventions
- [AI_NOTES.md](./AI_NOTES.md) — Real mistakes caught and human design decisions (recorded during development)
- [docs/E2E_TEST_REPORT.md](./docs/E2E_TEST_REPORT.md) — Playwright Chromium E2E test report across live FastAPI + Vite servers
- [docs/SUBMISSION_CHECKLIST.md](./docs/SUBMISSION_CHECKLIST.md) — Submission readiness tracker separating automated vs manual steps
- [docs/assignment-reference.md](./docs/assignment-reference.md) — Verified assignment specifications and supplied data inventory
