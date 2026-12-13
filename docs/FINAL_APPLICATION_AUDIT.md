# Daily Brew Platform — Final Application Quality Audit

Date: 2026-12-13  
Scope: End-to-end functional, API, data-integrity, security, responsive, and visual quality audit across **Daily Brew Store**, **Brew Buddy AI**, and **OrderFlow** (Sections 1–7 record the initial audit findings prior to remediation; Section 8 documents every post-audit fix and its verification results).  
Live Servers Observed: Backend `http://127.0.0.1:8000` (FastAPI/Uvicorn) + Frontend `http://localhost:5173` (React 19/Vite `v8.4.2`).  
Browser Runner Used: Headless Playwright Chromium (`chromium-1208`) because host Chrome DevTools MCP (`chrome_devtools`) could not attach (`DevToolsActivePort` absent / `chrome://inspect/#remote-debugging` disabled).

---

## 1. Automated Verification Summary

Executed fresh against the current repository before live browser checks:

| Suite / Check | Command | Outcome | Observed Result |
| :--- | :--- | :--- | :--- |
| Backend unit & API suite | `cd backend; uv run pytest -v` | **PASS** | `38 passed, 1 warning in 3.69s` (Starlette `httpx` deprecation warning only) |
| Frontend unit & UI suite | `cd frontend; npm test` | **PASS** | `Test Files 5 passed (5)`, `Tests 22 passed (22)` (`10.08s`) |
| Frontend TypeScript check | `cd frontend; npm run typecheck` | **PASS** | `tsc -b --noEmit` exited `0` |
| Frontend production build | `cd frontend; npm run build` | **PASS** | `✓ built in 806ms` (`44` modules, CSS `37.69 kB`, JS `307.98 kB`) |
| Supplied CSV preservation | Python CSV comparison check | **PASS** | `data/orders.csv` header + first 4 rows (`DB10231`–`DB10234`) match `data/supplied/orders.csv` identically (`1,004` total rows); `data/tickets.csv` matches `data/supplied/tickets.csv` identically (`T501`, `T502`) |

---

## 2. Module-by-Module Functional Audit

### Module 1: Daily Brew Store (`/store`, `/store/classic-cold-brew`, `/store/hazelnut-cold-brew`)

| Test Case | Result | Evidence & Details |
| :--- | :--- | :--- |
| Store landing hero & branding | **PASS** | Hero renders two-column editorial copy + `Daily Brew`-branded `/images/hero-cold-brew.jpg` (`4:3`, `1152×864`) cleanly. |
| Product photography loading & consistency | **PASS** | Collection (`/images/cold-brew-collection.jpg`), Classic (`/images/classic-cold-brew.jpg`), and Hazelnut (`/images/hazelnut-cold-brew.jpg`) all share matching `Daily Brew` bottles/labels and load with `naturalWidth > 0`. |
| Product details sourced from JSON | **PASS** | Classic renders `₹540`, `MRP ₹600`, `Save ₹60`, `200 ml × 6 pack`; Hazelnut renders `Pricing pending in catalog` (`price: null`, `mrp: null`), 3 benefits, ingredients, serving instructions, 4 FAQs, and illustrative sample reviews verbatim from `classic-cold-brew.json` and `hazelnut-cold-brew.json`. |
| Shopping bag add & price calculation | **PASS** | Card quick-add (`Add pack · ₹540`) + quantity increment + `Add to bag` added `3 packs` (`Subtotal: ₹1,620`). |
| Shopping bag clear & single-item removal | **PARTIAL** | `Clear bag` removed all items cleanly (`count === 0`), **but there is no per-item remove or `-`/`+` edit control inside the bag preview strip**, and local React state resets on route change away from `/store`. |
| Pending Hazelnut pricing | **PASS** | Clicking `Hazelnut Cold Brew` renders `"Pricing pending in catalog"`, `"Price pending confirmation"`, `"Ask Brew Buddy about this pack"`, and zero add-to-bag buttons. |
| Promo banner date boundaries (`page.clock`) | **PARTIAL / BUG** | Hidden at `2026-11-30T23:59:59+05:30`; visible at `2026-12-01T00:00:00+05:30` and `2026-12-31T23:59:59.000+05:30`; **hidden 999 ms early at `2026-12-31T23:59:59.500+05:30`** because `promoOffer.json` uses `"2026-12-31T23:59:59+05:30"` without `.999`; hidden at `2027-01-01T00:00:00+05:30`. |
| FAQ accordion interactions | **PASS** | All 4 FAQ items toggle `aria-expanded` (`true` ↔ `false`) cleanly. |
| Navigation & footer links | **PASS** | Header links and footer Store links (`/store/hazelnut-cold-brew`, `/store/classic-cold-brew`) update URLs and active product details smoothly. |

### Module 2: Brew Buddy AI (`/brew-buddy`)

To respect API limits, live browser testing used **4 live Gemini queries** (`gemini-3.5-flash-lite`), supplemented by **mocked Playwright route error/retry checks** and the **`pytest` backend suite (`38` tests)**:

| Test Case | Result | Evidence & Details |
| :--- | :--- | :--- |
| Live Baseline (`Full KB`) mode toggle | **PASS** | Switched to `Baseline (Full KB)` and sent `"How long does cold brew last once opened?"`: injected all 18 KB entries (`1392` in / `45` out / `1.224s`) and returned accurate `7 days` / `2–6°C` answer. |
| Live Optimized (`BM25`) Hinglish query | **PASS** | `"Cold brew kitne din chalega open karne ke baad?"` retrieved `kb-006` (`16.4887`) & `kb-001` (`13.9013`), used `355` input tokens (**74.5% reduction** vs Baseline), `35` output tokens (`0.957s`), and replied naturally in Hinglish. |
| Live Optimized Medical safety | **PASS** | `"Can I drink Daily Brew during pregnancy?"` retrieved `kb-003` (`8.6289`, `260` in / `34` out / `1.111s`); explicitly stated products are food not medicine, refused medical advice, and advised consulting a doctor. |
| Live Optimized Angry customer handling | **PASS** | `"This is ridiculous! My order hasn't arrived and nobody is helping me!"` retrieved `kb-004`, `kb-015`, `kb-017` (`437` in / `53` out / `0.719s`); responded empathetically, requested order number without inventing tracking, and displayed the UI `Support handoff` banner. |
| Loading indicator & Clear chat | **PASS** | `"Brew Buddy is checking the knowledge base…"` displayed during live requests; `Clear chat` reset thread cleanly back to welcome message. |
| API failure & Retry recovery | **PASS** | Aborting `POST /api/brew-buddy/chat` triggered `"Could not get a reply · Failed to fetch"` + `Retry message`; fulfilling retry with mocked JSON cleared the alert and appended the reply. |
| Unrelated / unanswerable / groundedness | **PASS (Suite + Prior Live Eval)** | Covered by `test_brew_buddy_services.py`, `test_kb_and_retriever.py`, and recorded `latest_eval.json` (`15/15` questions). Previously documented caveat: `eval_review` noted two English eval answers in Hinglish (`q-12`, `q-14`) and `"cafe queries"` (`q-03`) awaiting human sign-off, and unexpanded English phrasing `"How long does cold brew last after opening?"` favors `kb-006` in BM25 top-k. |

### Module 3: OrderFlow (`/orderflow`)

| Test Case | Result | Evidence & Details |
| :--- | :--- | :--- |
| Dashboard overview & ticket loading | **PASS** | Displays `1,004 orders (4 supplied + 1000 seeded)`, `2 open tickets` (`T502`, `T501`), and `65 delayed (>7d)`. |
| Order ID, AWB & Phone search | **PASS** | `DB10231` matched Asha R (`["DB10233", "DB10231"]`); `BD772110` matched `["DB10232"]`; `9876500011` returned `["DB10233", "DB10231"]` sorted newest-first (`25 Nov` before `20 Nov`). |
| Unknown order lookup | **PASS** | `"UNKNOWN999"` displayed `"No orders found"` empty state cleanly. |
| Suggested replies across all 4 statuses | **PASS** | Tested `DB10233` (`packed`), `DB10231` (`shipped`), `DB10232` (`delivered`), and `DB10234` (`returned`) — each used exact order items/courier/AWB/amount without fabricating data. |
| Editable reply drafts & Reset | **PASS** | Order draft and ticket draft textareas accepted edits cleanly; `Reset draft` restored original text. |
| Delayed shipment flag & missing `shipped_at` honesty | **PASS** | Seeded `DB20730` triggered `Delayed` badge; supplied `DB10231` displayed `Ship date unavailable` without false delay alerts. |
| Multiple open ticket handling | **PASS (Automated / Unit)** | Static `data/tickets.csv` has 2 tickets across 2 distinct phones (`0` live multi-ticket customers); `open_ticket_count > 1` badge & backend flagging are verified in `test_orderflow.py` and `OrderFlowPage.test.tsx`. |
| API failures & Retry recovery | **PASS** | Simulated HTTP `500` on `/api/orderflow/tickets` (`Unable to load tickets`) and `/api/orderflow/search` (`Order lookup failed`) both recovered cleanly via their `Retry` / `Retry search` buttons. |

---

## 3. API Integration Results

Observed against live FastAPI (`http://127.0.0.1:8000`) from browser `http://localhost:5173`:

- `GET /api/health`: `200 OK` (footer badge `API connected (development · v0.1.0)` on all routes)
- `GET /api/brew-buddy/evaluation`: `200 OK`
- `POST /api/brew-buddy/chat` + CORS `OPTIONS`: `200 OK` (`baseline` and `optimized`)
- `GET /api/orderflow/overview`: `200 OK`
- `GET /api/orderflow/tickets?status=open`: `200 OK`
- `GET /api/orderflow/search`: `200 OK`
- `POST /api/orderflow/suggested-reply` + CORS `OPTIONS`: `200 OK`
- **Browser Errors:** `0` console errors, `0` uncaught `pageerror` exceptions, `0` unexpected HTTP `>= 400` responses, `0` broken `<img>` elements.
- **CORS:** `allow_origins` matches `http://localhost:5173` and `http://127.0.0.1:5173`; all preflight & credential-less requests succeeded.

---

## 4. Responsive Testing Results (`1440px`, `1024px`, `768px`, `375px`)

Checked `/`, `/store`, `/brew-buddy`, and `/orderflow` across all 4 widths (`16` combinations) in Playwright Chromium:

| Width | Overflow (`sw > vw`) | Header Height | Wrapped Nav | Visual Inspection Notes |
| :--- | :--- | :--- | :--- | :--- |
| **1440px** (Desktop) | `False` (all 4 routes) | `73px` | `[]` | Clean grids, balanced typography, crisp photos, no overlap. |
| **1024px** (Laptop) | `False` (all 4 routes) | `73px` | `[]` | Clean 2-column grids, single-line buttons, clean footer alignment. |
| **768px** (Tablet) | `False` (all 4 routes) | `73px` | `[]` | **FAIL (Visual Overlap in `SiteFooter`)** — See Bug #1 below; also `Brew Buddy` toggle button text wraps onto 2 lines inside narrow button box. |
| **375px** (Mobile) | `False` (all 4 routes) | `73px` | `[]` (drawer) | Clean stacked cards, readable forms, full-width buttons, no horizontal scroll. |

---

## 5. Bugs & Discrepancies Found (With Severity)

| # | Severity | Area | Finding | Evidence |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Medium** | Shared Layout (`SiteFooter.tsx`) | At `768px` tablet width (`md:grid-cols-12` with three `md:col-span-4` columns), the `whitespace-nowrap` green `API connected (development · v0.1.0)` pill (~`255px` wide) overflows leftward out of its ~`240px` track and **collides directly with the `"Brand Overview"` link** in the `WORKSPACE` column across `/`, `/store`, `/brew-buddy`, and `/orderflow`. | Observed directly in `brew-buddy_768.png`, `orderflow_768.png`, and `home_768.png` screenshots. |
| **2** | **Medium** | Documentation (`README.md`, `docs/E2E_TEST_REPORT.md`, `docs/SUBMISSION_CHECKLIST.md`) | Outdated claims/metrics remain in submission docs: `README.md` lines 184/190 still state Daily Brew Store uses *"illustrative SVG packaging visuals"* and suggests *"Add genuine product photography"* as next week's work, and all three docs report **`20 passed`** frontend tests instead of the current **`22 passed`** (and pre-visual-polish screenshots/timings). | Verified directly against `README.md` (`L184–L200`) and live `npm test` (`22 passed`). |
| **3** | **Low** | Store Promo Config (`promoOffer.json`) | `endDate` is `"2026-12-31T23:59:59+05:30"` without `.999`, so any timestamp in the final second (`23:59:59.001`–`23:59:59.999` IST on Dec 31) evaluates as expired (`false`) 999 ms before midnight. | Verified via Playwright clock: `23:59:59.000` -> `True`, `23:59:59.500` -> `False`. |
| **4** | **Low** | Store Shopping Bag UX (`StorePage.tsx`) | Bag preview supports `Clear bag` only — no per-item remove (`Remove`) or inline quantity adjustment (`-`/`+`), and bag state is held only in `StorePage` memory (lost when navigating to `/brew-buddy` or `/orderflow`). | Verified on `/store` (`has_single_item_remove_button: false`). |
| **5** | **Low** | Routing (`routes.ts` / `App.tsx`) | Visiting an unknown path (e.g. `/nonexistent-route`) silently renders `/` Overview (`normalizeRoute` falls back to `"/"`) with no `"Page not found"` message while leaving the invalid URL in the address bar. | Verified in `integration.direct_routes_and_reload['/nonexistent-route']`. |
| **6** | **Low** | Brew Buddy Responsive (`BrewBuddyPage.tsx`) | At `768px` width, `Optimized (BM25)` / `Baseline (Full KB)` toggle labels wrap onto 2 cramped lines vertically (`Optimized\n(BM25)` and `Baseline (Full\nKB)`). | Observed in `brew-buddy_768.png`. |

*(Existing known limitations preserved by design: Hazelnut Cold Brew pricing intentionally remains pending (`null`); supplied `orders.csv` omits `shipped_at`; `tickets.csv` has 0 multi-ticket customers statically; Part B provisional quality grades and INR cost metadata await human confirmation.)*

---

## 6. Checks That Could Not Be Performed

1. **Interactive control inside host Chrome (`chrome_devtools` MCP):** Blocked because `C:\Users\parul\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` is missing (`chrome://inspect/#remote-debugging` not enabled). Verified in headless Playwright Chromium instead.
2. **Live Groq API requests:** `GROQ_API_KEY` is not configured in `.env` (`LLM_PROVIDER=gemini` active); Groq error/token parsing is covered via unit tests (`test_llm_and_eval.py`).
3. **Final INR cost per 1,000 queries & approved evaluation scores:** `LLM_INPUT_PRICE_PER_M_USD` / `LLM_OUTPUT_PRICE_PER_M_USD` are unset, and human approval on `backend/evals/results/latest_eval_review.md` (`q-03`, `q-12`, `q-14`) plus the human override entry in `AI_NOTES.md` remain pending.
4. **Live 100,000-order database load benchmark:** Documented as index/Big-O design in `README.md`; not benchmarked at 100k rows.

---

## 7. Recommended Fixes (For Subsequent Fix Phase)

1. **Fix `SiteFooter.tsx` `768px` column overlap (Medium):** Change footer desktop breakpoint from `md:grid-cols-12` (where `3 × 4` columns cramp `API connected` at `768px`) to `lg:grid-cols-12` (so at `768px` tablet width the `Service Status` block stacks cleanly below or shares a 2-row tablet grid cleanly with zero overlap), or allow clean wrapping / full column width at `md:col-span-12 lg:col-span-4`!
2. **Sync Documentation (`README.md`, `docs/E2E_TEST_REPORT.md`, `docs/SUBMISSION_CHECKLIST.md`) (Medium):** Update outdated references from `"illustrative SVG packaging"` to the integrated Daily Brew studio photography, update frontend test count (`22 passed`) & build output, and summarize verified Baseline + Optimized browser test coverage from this audit.
3. **Use `.999` End-of-Day Timestamp in `promoOffer.json` (Low):** Update `"endDate"` from `"2026-12-31T23:59:59+05:30"` to `"2026-12-31T23:59:59.999+05:30"` (already supported by `EXPLICIT_TZ_ISO_RE` in `promo.ts`!) and adjust `promoOffer.test.ts` if needed so Dec 31 `23:59:59.xxx` stays active through the full final second.
4. **Improve Shopping Bag Item Controls & Persistence (Low):** Add a compact remove (`Remove` / `×`) button per line item inside the bag preview strip and optionally lift `bagItems` state to `App.tsx` (or `sessionStorage`) so navigating to `/brew-buddy` and back preserves bag items.
5. **Polish Brew Buddy `768px` Mode Toggle & Unknown Route Feedback (Low):** Add `whitespace-nowrap` (or slightly narrower toggle container sizing cleanly alongside `shrink-0`) on `BrewBuddyPage` mode buttons so `Optimized (BM25)` and `Baseline (Full KB)` don't awkwardly wrap at `768px`; optionally display a gentle dismissible note or 404 banner when an unknown route renders `/` fallback.

---

## 8. Post-Audit Remediation Log & Verification Results

Every issue reported in Section 5 was fixed in priority order without altering supplied CSV data, catalog prices, BM25 retrieval behavior, or existing API contracts.

### Issue #1 (Medium) — `SiteFooter` `768px` Tablet Column Overlap
- **Original issue**: At `768px` (`md` breakpoint), the three `md:col-span-4` footer columns cramped the right-aligned `API connected (development · v0.1.0)` pill (~`255px` wide), causing it to collide horizontally with `"Brand Overview"` in the middle `Workspace` link list across `/`, `/store`, `/brew-buddy`, and `/orderflow`.
- **Root cause**: Three equal `md:col-span-4` columns gave only ~`229px` per column inside the `768px` container while the status pill used `whitespace-nowrap`.
- **Files changed**: [`frontend/src/components/layout/SiteFooter.tsx`](../frontend/src/components/layout/SiteFooter.tsx)
- **Fix applied**: Changed the brand and link columns to `md:col-span-6 lg:col-span-4`, and updated the `Service Status` column to `md:col-span-12 lg:col-span-4 lg:items-end` with `lg:text-right` and `lg:justify-end`, so the status row stacks cleanly beneath the two upper columns at `768px` tablet width and stays three-column at `1024px`/`1440px`.
- **Verification result**: **PASS** — Inspected Playwright Chromium bounding boxes and screenshots (`home_768.png`, `brew-buddy_768.png`, `orderflow_768.png`) across all 20 viewport-route pairs (`1440px`, `1024px`, `768px`, `375px` × `/`, `/store`, `/store/hazelnut-cold-brew`, `/brew-buddy`, `/orderflow`); `footerOverlap: false`, `overflow: false`, and clean visual stacking confirmed on `768px` and three-column alignment confirmed on `1024px`/`1440px`.

### Issue #2 (Medium) — Documentation Drift (`README.md`, `E2E_TEST_REPORT.md`, `SUBMISSION_CHECKLIST.md`)
- **Original issue**: Docs still stated Daily Brew Store used `"illustrative SVG packaging visuals"`, suggested adding product photography next week, reported `20 passed` frontend tests instead of current counts, and omitted live `Baseline` and `768px`/`1024px` verification already executed.
- **Root cause**: Docs were written before the studio photography integration, additional tests, and tablet responsive audit.
- **Files changed**: [`README.md`](../README.md), [`docs/E2E_TEST_REPORT.md`](./E2E_TEST_REPORT.md), [`docs/SUBMISSION_CHECKLIST.md`](./SUBMISSION_CHECKLIST.md), [`docs/FINAL_APPLICATION_AUDIT.md`](./FINAL_APPLICATION_AUDIT.md)
- **Fix applied**: Updated `README.md`, `SUBMISSION_CHECKLIST.md`, and appended Section 8 in `E2E_TEST_REPORT.md` to accurately describe the integrated studio photos (`hero-cold-brew.jpg`, `classic-cold-brew.jpg`, `hazelnut-cold-brew.jpg`, `cold-brew-collection.jpg`) with SVG fallback, `24` frontend tests / `38` backend tests, post-audit `1440px`/`1024px`/`768px`/`375px` browser checks, and `Baseline` live verification while preserving still-pending human approvals (`latest_eval_review.md`, `AI_NOTES.md` human override, INR cost metadata).
- **Verification result**: **PASS** — Cross-checked documented file names, test counts, and pending items directly against disk files and latest test runs.

### Issue #3 (Low) — `promoOffer.json` Sub-Second End-Date Cutoff
- **Original issue**: `"endDate": "2026-12-31T23:59:59+05:30"` expired 999 ms before midnight (`2026-12-31T23:59:59.500+05:30` evaluated to `false`).
- **Root cause**: Integer second `23:59:59` parses to `.000` milliseconds in `Date.parse`, whereas `EXPLICIT_TZ_ISO_RE` in `promo.ts` already accepts `.1`–`.3` millisecond digits.
- **Files changed**: [`frontend/src/data/promoOffer.json`](../frontend/src/data/promoOffer.json), [`frontend/src/__tests__/promoOffer.test.ts`](../frontend/src/__tests__/promoOffer.test.ts)
- **Fix applied**: Updated `"endDate"` in `promoOffer.json` to `"2026-12-31T23:59:59.999+05:30"` and added unit assertions for `23:59:59.500+05:30` and `23:59:59.999+05:30`.
- **Verification result**: **PASS** — `promoOffer.test.ts` (`6` tests) passed; Playwright Chromium verified via `page.clock.set_fixed_time` that `Winter Cold Brew Offer` is visible at `2026-12-31T23:59:59.500+05:30` (`2026-12-31T18:29:59.500Z`) and `2026-12-31T23:59:59.999+05:30`, and hidden at `2027-01-01T00:00:00.000+05:30`.

### Issue #4 (Low) — Store Shopping Bag Item Controls & Cross-Route Persistence
- **Original issue**: The Store bag preview offered only `Clear bag` with no per-item `-`/`+`/`Remove` buttons, and state lived inside `StorePage.tsx` so navigating to `/brew-buddy` or `/orderflow` reset the bag.
- **Root cause**: `bagItems` state was local to `StorePage` and only exposed `onAddToBag` / `onClearBag`.
- **Files changed**: [`frontend/src/types/store.ts`](../frontend/src/types/store.ts), [`frontend/src/utils/productCatalog.ts`](../frontend/src/utils/productCatalog.ts), [`frontend/src/App.tsx`](../frontend/src/App.tsx), [`frontend/src/pages/StorePage.tsx`](../frontend/src/pages/StorePage.tsx), [`frontend/src/__tests__/StorePage.test.tsx`](../frontend/src/__tests__/StorePage.test.tsx), [`frontend/src/__tests__/AppIntegration.test.tsx`](../frontend/src/__tests__/AppIntegration.test.tsx)
- **Fix applied**: Extracted pure shared bag reducers (`addBagItem`, `updateBagItemQuantity`, `removeBagItem`) in `productCatalog.ts`; lifted `bagItems` state into `App.tsx` (while keeping local fallback inside `StorePage.tsx` for isolated rendering); rendered compact `-`/`+` pack buttons and a `Remove` control per line item in `StorePage.tsx`'s bag preview.
- **Verification result**: **PASS** — `StorePage.test.tsx` (`8` tests) verified `+`/`-` (`2 packs` → `3 packs` → `2 packs`) and per-item `Remove`; `AppIntegration.test.tsx` verified bag persistence across `/store` → `/brew-buddy` → `/store`; Playwright Chromium verified the identical add (`2 packs · ₹1,080`), increment (`3 packs · ₹1,620`), decrement (`2 packs · ₹1,080`), cross-route persistence, and per-item removal flows on live `/store`.

### Issue #5 (Low) — Unknown URL Silent Fallback Without 404 Message
- **Original issue**: Navigating to an unmatched path (e.g., `/nonexistent-route`) silently rendered Overview (`/`) with no 404 feedback.
- **Root cause**: `normalizeRoute()` returned `"/"` for any non-matching pathname and `App.tsx` checked only `route === "/" | "/store" | "/brew-buddy" | "/orderflow"`.
- **Files changed**: [`frontend/src/utils/routes.ts`](../frontend/src/utils/routes.ts), [`frontend/src/App.tsx`](../frontend/src/App.tsx), [`frontend/src/__tests__/AppIntegration.test.tsx`](../frontend/src/__tests__/AppIntegration.test.tsx)
- **Fix applied**: Added `isKnownRoute(pathname)` in `routes.ts` (allowing `/`, `/store`, `/store/*`, `/brew-buddy`, `/orderflow`) and rendered a `404 · Page Not Found` section (`"We couldn't find that page."`, displaying the unmatched pathname with `"Back to Overview"` and `"Visit Daily Brew Store"` actions) in `App.tsx` when `!knownRoute`.
- **Verification result**: **PASS** — `AppIntegration.test.tsx` verified unknown path `/unknown-brew-path` recovery to `/`; Playwright Chromium verified `/nonexistent-route` (`not_found_1440.png`) renders `"404 · Page Not Found"` cleanly and recovers to `http://localhost:5173/` on clicking `"Back to Overview"`.

### Issue #6 (Low) — `768px` Brew Buddy Mode Toggle Wrapping
- **Original issue**: At `768px` width, `Optimized (BM25)` and `Baseline (Full KB)` toggle button labels wrapped onto two lines inside narrow containers.
- **Root cause**: The header row's toggle container and buttons lacked `shrink-0` and `whitespace-nowrap`.
- **Files changed**: [`frontend/src/pages/BrewBuddyPage.tsx`](../frontend/src/pages/BrewBuddyPage.tsx)
- **Fix applied**: Added `shrink-0` to the mode switcher wrapper (`inline-flex shrink-0`) and `whitespace-nowrap` to both mode toggle buttons.
- **Verification result**: **PASS** — Verified in Playwright Chromium `brew-buddy_768.png` and computed button bounding boxes (`Optimized (BM25)`: `height 36px, width 128px`; `Baseline (Full KB)`: `height 36px, width 120px`; both single-line, `overflow: false`).

### Post-Fix Complete Regression Summary
- **Backend (`cd backend; uv run pytest -v`)**: `38 passed, 1 warning in 3.42s` (includes all health, KB, retriever, LLM/eval, and OrderFlow API endpoint tests)
- **Frontend tests (`cd frontend; npm test`)**: `Test Files 5 passed (5)`, `Tests 24 passed (24)`
- **Frontend TypeScript (`cd frontend; npm run typecheck`)**: Exited `0` (`tsc -b --noEmit`)
- **Frontend Production Build (`cd frontend; npm run build`)**: `✓ built in 763ms` (`dist/index.html 0.77 kB`, CSS `38.22 kB`, JS `311.23 kB`)
- **Live Playwright Chromium Re-Test (`1440px`, `1024px`, `768px`, `375px`)**: Passed all 20 viewport/route checks (`overflow: false`, `footerOverlap: false`, `headerH: 73`, `wrappedNav: []`, `brokenImgs: 0`), direct `/store/hazelnut-cold-brew` reload, `/nonexistent-route` 404 recovery, bag `-`/`+`/`Remove` + cross-route persistence, `page.clock` promo boundary checks, live `Optimized` (`kb-006`) + `Baseline` (`doctor`) Brew Buddy chats + HTTP `503` `Retry message` recovery, and OrderFlow `DB10231`/`BD772110`/`9876500011`/`UNKNOWN999` lookup + draft edit/`Reset draft` + HTTP `500` `Retry search` recovery, with `0` console errors, `0` uncaught page errors, and `0` unintended `>= 400` responses.

---

## 9. Final Pre-Submission Regression Pass

An independent final regression check was executed across all backend APIs, frontend builds/tests, security/data integrity checks, and Playwright Chromium journeys (`1440px`, `1024px`, `768px`, `375px`):

- **Minor Polish Caught During Visual Screenshot Review**:
  - Updated `#selected-order-draft` in [`frontend/src/pages/OrderFlowPage.tsx`](../frontend/src/pages/OrderFlowPage.tsx) from `rows={4}` to `rows={6}` (matching ticket draft textareas) so multi-line shipped order drafts (`DB10231`) display without vertical clipping on desktop (`1440px`) and tablet (`768px`).
  - Updated [`.env.example`](../.env.example) comment on `VITE_API_BASE_URL` to remove a stale mention of a Vite proxy and state the actual default (`http://127.0.0.1:8000`), and added the `/docs` Swagger URL to [`README.md`](../README.md).
- **Backend Live API Verification (`http://127.0.0.1:8000`)**: Confirmed `200 OK` on `/docs` (Swagger UI), `/openapi.json` (`8` paths), `/api/health` (with `Access-Control-Allow-Origin: http://localhost:5173`), `/api/brew-buddy/kb` (`18` entries), `/api/brew-buddy/evaluation` (`completed`, `15` questions), `OPTIONS /api/brew-buddy/chat`, `/api/orderflow/overview` (`1,004` orders, `2` open tickets, `65` delayed), `/api/orderflow/search?q=DB10231`, `/api/orderflow/tickets?status=open`, and `/api/orderflow/suggested-reply` (`200 OK`), plus `422` validation on whitespace `/chat` payloads and `404` on unknown order draft requests.
- **Playwright Chromium Regression Matrix (`27` viewport-route scans)**: Inspected Landing (`/`), Store (`/store`), Classic detail (`/store/classic-cold-brew`), Hazelnut detail (`/store/hazelnut-cold-brew`), Brew Buddy conversation (`/brew-buddy` with multi-turn `Optimized` + `Baseline` messages), and OrderFlow dashboard (`/orderflow` populated with search results, active draft, and open tickets) across `1440px`, `1024px`, `768px`, and `375px` (`overflow: false`, `footerOverlap: false`, `headerH: 73px`, `wrappedNav: []`, `brokenImgs: 0`, `outOfViewport: []`, `0` clipped non-`.sr-only` controls, `0` console/page/HTTP errors) plus mobile drawer navigation (`#mobile-primary-nav`) and `404` fallback recovery.
- **Security & Assignment Integrity Audit**: `.gitignore` ignores `.env` / `frontend/.env` / `backend/.env`; `0` secret matches or `console.log` debug traces across `117` tracked and new files; `data/orders.csv` (`1,004` rows), `data/tickets.csv` (`2` rows), and `data/kb/01_supplied_kb.json` (`kb-001`–`kb-005`) preserve all supplied records intact.
- **Submission Readiness Note**: Engineering & functional deliverables pass all checks, while final manual human steps (`AI_NOTES.md` human override placeholder, provisional `latest_eval_review.md` score sign-off, optional INR cost variables, <=5-minute walkthrough recording, and `git commit`/`push`) remain open for the author before submitting.
