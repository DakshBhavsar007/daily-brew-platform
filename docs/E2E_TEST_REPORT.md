# Daily Brew Platform — End-to-End Test Report

Date: 2026-12-13  
Browser Engine Used: Playwright Chromium (`chromium-1208` headless) via pre-installed Anaconda Playwright (`playwright.exe`)  
Note on Scope: Sections 1–7 preserve the initial pre-upgrade E2E pass (`20` frontend tests, initial Store layout). See Section 8 below and [`docs/FINAL_APPLICATION_AUDIT.md`](./FINAL_APPLICATION_AUDIT.md) for post-Store-upgrade (`1440px`, `1024px`, `768px`, `375px`), live `Baseline` + `Optimized` browser coverage, and remediation results (`24` frontend tests, `38` backend tests).  
Note on Browser Tooling: Chrome DevTools MCP (`chrome_devtools`) could not attach because `DevToolsActivePort` was absent (`chrome://inspect/#remote-debugging` not enabled on the host Chrome profile), so interactive DOM, network, console, and visual screenshot verification was executed in real headless Chromium against both live dev servers running simultaneously.

---

## 1. Server Startup & Connectivity

| Check | Status | Details |
| :--- | :--- | :--- |
| FastAPI backend startup (`uvicorn app.main:app --host 127.0.0.1 --port 8000`) | **PASS** | Started cleanly (`Uvicorn running on http://127.0.0.1:8000`). |
| React / Vite frontend startup (`vite --host localhost --port 5173`) | **PASS** | Ready in `1755 ms` on `http://localhost:5173/` (`strictPort: true`). |
| Frontend -> Backend API connectivity (`/api/health`) | **PASS** | Footer pill displayed `API connected (development · v0.1.0)`. |
| CORS & preflight (`localhost:5173` -> `127.0.0.1:8000`) | **PASS** | `OPTIONS /api/brew-buddy/chat` and `OPTIONS /api/orderflow/suggested-reply` returned `200 OK`; all live API calls succeeded without CORS blocks. |

---

## 2. Route-by-Route Verification

Tested both client-side navigation and direct URL loads + browser page reloads (`page.reload()`).

| Route | Desktop (`1440x900`) | Mobile (`375x812`) | Direct Load & Reload | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/` (Overview) | **PASS** | **PASS** | **PASS** | `scrollWidth === innerWidth` (`1440` and `375`), `overflowingElements: []`, header height `73px`. |
| `/store` (Classic Cold Brew) | **PASS** | **PASS** | **PASS** | Loads JSON catalog (`classic-cold-brew.json` + `hazelnut-cold-brew.json`), zero overflow. |
| `/store/hazelnut-cold-brew` | **PASS** | **PASS** | **PASS** | Reloaded directly at `/store/hazelnut-cold-brew` with zero 404/fallback error; Hazelnut details rendered via shared template. |
| `/brew-buddy` | **PASS** | **PASS** | **PASS** | Reloaded cleanly; `/api/brew-buddy/evaluation` showed `Live eval recorded (15 questions · gemini-3.5-flash-lite)` without API-key warning. |
| `/orderflow` | **PASS** | **PASS** | **PASS** | Reloaded cleanly; overview strip (`1,004 orders (4 supplied + 1000 seeded)`, `2 open tickets`, `65 delayed (>7d)`) and open tickets rendered. |
| Mobile navigation drawer (`#mobile-primary-nav`) | N/A | **PASS** | N/A | Opening mobile menu and clicking `OrderFlow` navigated to `/orderflow`. |

---

## 3. Feature Testing Results

### Part A — Daily Brew Store (`/store` and `/store/hazelnut-cold-brew`)

| Feature Check | Status | Observed Result |
| :--- | :--- | :--- |
| Classic Cold Brew pricing & pack size | **PASS** | Displayed `₹540`, `MRP ₹600` (`Save ₹60 (10% off)`), and `200 ml × 6 pack`. |
| Sample bag add / clear interaction | **PASS** | Clicking `Add to bag · ₹540` showed `Bag preview (1 pack) · Daily Brew Classic Cold Brew × 1 · Subtotal: ₹540`; `Clear bag` removed preview cleanly (no fake checkout). |
| Product switching (`/store` -> `/store/hazelnut-cold-brew`) | **PASS** | Clicking `View details` on Hazelnut card updated URL to `/store/hazelnut-cold-brew` and rendered `Daily Brew Hazelnut Cold Brew`. |
| Missing Hazelnut pricing handled honestly | **PASS** | Displayed `"Pricing pending in catalog"` and assignment note; `Add to bag` button count = `0` (no invented ₹ price). |
| FAQ accordion (`4` items) | **PASS** | Item 1 toggled `aria-expanded` `true -> false`; Item 2 toggled `false -> true`. |
| Promotional banner active date (`2026-12-13`) & coupon copy | **PASS** | `Winter Cold Brew Offer` (`BREW15`) rendered on `2026-12-13`; clicking copy updated button label to `BREW15 Copied`. |
| Promotional banner date bounds (Playwright `page.clock`) | **PASS** | Hidden at `2026-11-15T12:00:00+05:30`, visible at `2026-12-13T12:00:00+05:30`, hidden at `2027-01-10T12:00:00+05:30`. |

### Part B — Brew Buddy AI (`/brew-buddy`)

Note: Live browser tests hit the configured Gemini model (`gemini-3.5-flash-lite`) through FastAPI `/api/brew-buddy/chat` in default `Optimized (BM25)` mode.

| Feature Check | Status | Observed Result |
| :--- | :--- | :--- |
| English KB question (updated suggested chip `"How should I store cold brew once opened?"`) | **PASS** | Showed `"Brew Buddy is checking the knowledge base…"`, retrieved `kb-001 (storage, 8.243)`, returned `"Once opened, keep Daily Brew cold brew refrigerated at 2–6°C and finish it within 7 days."` (`in 269 · out 26 · 1.293s`). |
| Hinglish question (`"Cold brew kitne din chalega open karne ke baad?"`) | **PASS** | Retrieved `kb-006 (16.4887)` and `kb-001 (13.9013)`; responded naturally in Hinglish (`"fridge mein (2–6°C par) rakhna chahiye, aur ise 7 din ke andar-andar khatam kar lena chahiye"` · `in 355 · out 59 · 1.207s`). |
| Unmatched / off-topic question (`"Who won yesterday's IPL cricket match?"`) | **PASS** | `None matched` (`in 218 · out 32 · 1.866s`); replied with support handoff and stayed scoped to Daily Brew with `Limited KB match` callout. |
| Network error & recovery (`POST /api/brew-buddy/chat` aborted via Playwright route) | **PASS** | Showed `Could not get a reply` alert with `Retry message`; after removing route abort, clicking `Retry message` recovered cleanly with grounded `kb-009`/`Classic Cold Brew` answer. |
| Baseline mode toggle in live browser E2E | **NOT TESTED** | Baseline toggle styling/state exists and backend/unit tests cover it, but only default `Optimized (BM25)` live chat requests were sent in the Playwright run. |
| Additional viewport widths (`390px`, `768px`, `1024px`) live screenshots | **NOT TESTED** | Verified `1440px` desktop and `375px` mobile directly in Playwright; intermediate breakpoints rely on Tailwind responsive classes and JS unit tests. |

### Part C — OrderFlow (`/orderflow`)

| Feature Check | Status | Observed Result |
| :--- | :--- | :--- |
| Open support tickets load (`T501`, `T502`) | **PASS** | Displayed `2 tickets` (`T502` Returned `DB10234` and `T501` Packed `DB10233`) with latest-order context and editable reply drafts. |
| Search supplied order ID (`DB10231`) | **PASS** | Returned `DB10231`, `Asha R`, `9876500011`, `Shipped`, `Delhivery`, `DL883201`, `560034`, `₹540`, and honest `Ship date unavailable` pill (no inferred delay). |
| Search valid phone (`9876500011`) newest-first ordering | **PASS** | Returned table rows in exact newest-first order: `["DB10233", "DB10231"]` (`25 Nov 2026` before `20 Nov 2026`). |
| Delayed seeded order (`DB20730`) | **PASS** | Clicking `Delayed >7d (DB20730)` displayed the `Delayed` warning badge alongside shipping details. |
| Unknown order lookup (`UNKNOWN99999`) | **PASS** | Displayed `No orders found for "UNKNOWN99999"` empty state cleanly. |
| Suggested reply generation, editing & reset | **PASS** | Clicking `Draft reply` populated `#selected-order-draft` for `DB10231` (`Shipped` status template mentioning `Delhivery` and `DL883201`); text editing and `Reset draft` on ticket drafts worked cleanly. |
| Search error & retry recovery (simulated HTTP 500 via Playwright route) | **PASS** | Rendered `Order lookup failed · Simulated server error` alert; clicking `Retry search` after clearing route interception recovered `DB10231` rows. |

---

## 4. Visual, Console & Server Terminal Inspection

- **Desktop (`1440x900`) & Mobile (`375x812`) visual checks (12 screenshots inspected)**:
  - Warm cream (`#F7F3EC`), espresso (`#241914`), paper (`#FFFEFB`), coffee brown (`#493329`), and terracotta accents render consistently across Overview, Store, Brew Buddy, and OrderFlow without generic AI gradients or visual clutter.
  - Zero horizontal overflow (`scrollWidth === innerWidth`) across all 5 desktop routes (`1440px`), all 5 mobile routes (`375px`), and mobile OrderFlow search results (`375px`).
  - Zero broken `<img>` elements.
- **Browser Console & Page Errors**:
  - Normal navigation, reloads, and live API flows produced **0 console errors**, **0 console warnings**, **0 uncaught page errors**, and **0 HTTP `>= 400` responses**.
  - During dev-mode navigation and page reloads, Playwright observed `27` `net::ERR_ABORTED` events from initial React 19 `<StrictMode>` double-effect cleanup `AbortController.abort()` calls on `GET /api/health`, `GET /api/brew-buddy/evaluation`, `GET /api/orderflow/overview`, and `GET /api/orderflow/tickets?status=open`. The UI ignores aborted signals as designed and immediately completes the subsequent active fetch (`200 OK`).
  - Simulated error tests intentionally produced the expected `net::ERR_FAILED` (`POST /api/brew-buddy/chat`) and HTTP `500` (`GET /api/orderflow/search`) error alerts and recovered on retry.
- **Backend Terminal Log (`uvicorn`)**:
  - All completed API requests returned `200 OK` (`OPTIONS` preflights and live routes).
  - Four benign Windows `asyncio.proactor_events` `ConnectionResetError: [WinError 10054]` callbacks occurred when client reloads / React `<StrictMode>` aborts closed sockets mid-response; no application exceptions occurred.

---

## 5. Bugs Discovered and Fixes Applied

1. **Stale Landing Page Subtitle (`frontend/src/pages/LandingPage.tsx`)**:
   - *Found*: Visual screenshot of `/` showed `"Foundation initialized. Modules will be added sequentially."` next to all three `Available` module rows.
   - *Fix*: Updated copy to `"All three workspace modules are live and connected."`
2. **Broken First Suggested Prompt on Brew Buddy (`frontend/src/pages/BrewBuddyPage.tsx`)**:
   - *Found*: Sending the original first `"Try asking"` pill (`"How long does cold brew last after opening?"`) returned `"I don't have that detail in my knowledge base"` in Optimized mode. Inspecting retrieval behavior (without altering BM25) showed `kb-006` matched `"long"`, `"last"`, and `"opening"` (about unopened cold brew + instant coffee) above `kb-001` (`"store"` / `"opened"` / `7 days`).
   - *Fix*: Updated `SUGGESTED_QUESTIONS[0]` to `"How should I store cold brew once opened?"`, which retrieves `kb-001` (`score: 8.243`) and answers accurately (`2–6°C`, `finish within 7 days`) on click.
3. **OrderFlow Table Action Button Wrapping (`frontend/src/components/orderflow/OrderResultsPanel.tsx`)**:
   - *Found*: On `1440px` OrderFlow table rows, the `"Draft reply"` button wrapped across two lines (`Draft` / `reply`).
   - *Fix*: Added `whitespace-nowrap` to the desktop table action button so it renders cleanly on one line.
4. **Ticket Reply Textarea Line Clipping (`frontend/src/components/orderflow/TicketWorkflowPanel.tsx`)**:
   - *Found*: Open ticket reply textareas (`rows={5}`) clipped the final line behind a scrollbar on `T501` and `T502`.
   - *Fix*: Increased `rows={5}` to `rows={6}` so default suggested replies read cleanly without vertical clipping.

---

## 6. Remaining Known Issues & Tooling Notes

- **BM25 Lexical Phrasing Sensitivity (Expected / Unmodified)**: As observed with `"How long does cold brew last after opening?"`, exact English synonyms/inflections not in `_HINGLISH_SYNONYMS` or `_PLURAL_NORMALIZATION` (`last`/`opening` vs `finish`/`opened` in `kb-001`) can miss the intended entry when another entry (`kb-006`) shares the query wording. Left untouched per the rule not to modify the BM25 algorithm or evaluation results.
- **React Dev `<StrictMode>` `ERR_ABORTED` Noise**: Local Vite dev (`StrictMode`) double-mounts initial effects, aborting the first fetch cleanly; production builds (`npm run build`) do not run `StrictMode` double-invocation checks.
- **Chrome DevTools MCP Unavailable**: Host Chrome did not expose `DevToolsActivePort`; automated browser checks used pre-installed headless Playwright Chromium instead.

---

## 7. Final Verification Command Results (Post-Fix)

All verification commands ran after the final frontend edits and after stopping the temporary dev server daemons:

| Check | Command | Status | Exact Result |
| :--- | :--- | :--- | :--- |
| Backend tests | `cd backend; uv run pytest -q` | **PASS** | `38 passed, 1 warning in 4.40s` |
| Frontend tests | `cd frontend; npm test` | **PASS** | `Test Files 5 passed (5)`, `Tests 20 passed (20)` (`15.14s`) |
| TypeScript check | `cd frontend; npm run typecheck` | **PASS** | Exited `0` (`tsc -b --noEmit`) |
| Production build | `cd frontend; npm run build` | **PASS** | `✓ built in 1.18s` (`dist/index.html 0.77 kB`, CSS `30.77 kB`, JS `296.09 kB`) |

---

## 8. Post-Audit & Store Upgrade Re-Verification (Latest)

Following the Daily Brew Store studio-photography upgrade and remediation of all findings in [`docs/FINAL_APPLICATION_AUDIT.md`](./FINAL_APPLICATION_AUDIT.md):

- **Expanded Responsive Coverage (`1440px`, `1024px`, `768px`, `375px`)**: Verified `/`, `/store`, `/store/hazelnut-cold-brew`, `/brew-buddy`, and `/orderflow` across all 4 viewport widths in Playwright Chromium with `0` horizontal overflow, `headerH = 73px`, single-line header links, `0` broken images (`hero-cold-brew.jpg`, `classic-cold-brew.jpg`, `hazelnut-cold-brew.jpg`, `cold-brew-collection.jpg`), zero `SiteFooter` collision at `768px`, and single-line `Brew Buddy` mode toggle buttons (`36px` height) at `768px` and `375px`.
- **Previously Untested Cases Now Passed Live**: Verified **Baseline (`Full KB`)** mode in the live browser (medical pregnancy safety advice), sub-second promo boundaries (`2026-12-31T23:59:59.500+05:30` and `.999+05:30` visible; `2027-01-01T00:00:00.000+05:30` hidden via `page.clock.set_fixed_time`), `404 · Page Not Found` handling on `/nonexistent-route` with recovery to `/`, and per-item bag `-`/`+`/`Remove` controls persisted across `/store` -> `/brew-buddy` -> `/store`.
- **Latest Automated Results**: Backend `uv run pytest -v` (`38 passed`), frontend `npm test` (`Test Files 5 passed (5)`, `Tests 24 passed (24)`), `npm run typecheck` (exit `0`), and `npm run build` (`✓ built in 763ms`).
