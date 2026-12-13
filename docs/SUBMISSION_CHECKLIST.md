# Daily Brew Platform — Final Submission Checklist

Prepared for the **Daily Brew** Tech Intern take-home assignment. Items below separate automated work completed in this repository from tasks requiring your manual execution or explicit sign-off before submitting.

---

## 1. Completed Automatically

- [x] **Three assignment modules implemented**:
  - **Part A — Daily Brew Store**: Reusable JSON-driven `ProductDetailTemplate` ([classic-cold-brew.json](../frontend/src/data/products/classic-cold-brew.json), [hazelnut-cold-brew.json](../frontend/src/data/products/hazelnut-cold-brew.json)) and timezone-validated `PromoBanner` ([promoOffer.json](../frontend/src/data/promoOffer.json)).
  - **Part B — Brew Buddy AI**: Preserved 5 supplied KB entries (`kb-001`–`kb-005`) + 13 added entries, preserved baseline ([baseline_from_pdf.py](./supplied/baseline_from_pdf.py), [baseline.py](../backend/app/services/brew_buddy/baseline.py)), pure-Python BM25 retrieval ([optimized.py](../backend/app/services/brew_buddy/optimized.py), [retriever.py](../backend/app/services/brew_buddy/retriever.py)), and `/brew-buddy` chat UI.
  - **Part C — OrderFlow**: Preserved supplied CSV records ([data/supplied/orders.csv](../data/supplied/orders.csv), [data/supplied/tickets.csv](../data/supplied/tickets.csv)), reproducibly generated 1,000 orders (`seed=20261213`) with separate generated `shipped_at` timestamps, hash/sorted-bucket search, `>7d` delay & `>1` open ticket flags, grounded editable reply drafts, and `/orderflow` UI.
- [x] **Live 15-question Part B evaluation executed**: Ran `uv run python -m evals.run_eval --delay-seconds 0.5` on `gemini` / `gemini-3.5-flash-lite` (`15/15` Baseline & `15/15` Optimized succeeded) and saved [latest_eval.json](../backend/evals/results/latest_eval.json), [latest_eval.md](../backend/evals/results/latest_eval.md), and provisional review [latest_eval_review.md](../backend/evals/results/latest_eval_review.md).
- [x] **Core documentation created**: [AGENTS.md](../AGENTS.md) and [README.md](../README.md) cover setup (<5 min), dependencies, architecture, environment variables, commands, evaluation measurements, limitations, 100k scaling analysis, and next-week improvements.
- [x] **Genuine AI session logs exported**: Extracted verbatim `USER_INPUT` and `PLANNER_RESPONSE` turns with exact timestamps into [ai-logs/session-messages.jsonl](../ai-logs/session-messages.jsonl) and [ai-logs/session-transcript.md](../ai-logs/session-transcript.md).
- [x] **AI_NOTES mistakes documented**: Documented 3 verified AI implementation/eval mistakes caught during development in [AI_NOTES.md](../AI_NOTES.md).
- [x] **Live end-to-end & visual QA via Playwright Chromium (`1440px`, `1024px`, `768px`, `375px`)**: Tested simultaneous FastAPI (`8000`) + Vite (`5173`) servers using pre-installed headless Playwright Chromium (`chromium-1208`), verified OpenAPI `/docs` + all backend endpoints, all 5 routes + `404` fallback, direct reloads, mobile drawer (`#mobile-primary-nav`), Store studio photography + per-item bag persistence + promo sub-second clock boundaries, both Brew Buddy `Optimized` and `Baseline` live modes + error recovery, and OrderFlow search/tickets/drafts/flags + error recovery across Landing, Store, Classic, Hazelnut, Brew Buddy, and OrderFlow screenshots as recorded in [FINAL_APPLICATION_AUDIT.md](./FINAL_APPLICATION_AUDIT.md). *(Chrome DevTools MCP was unavailable due to missing `DevToolsActivePort`.)*
- [x] **Automated tests, type checking, build, and secret hygiene verified**: Post-fix backend `pytest` (`38 passed`), frontend `vitest` (`24 passed`), `tsc -b --noEmit`, `vite build`, `.gitignore` exclusions, `0` debug/secret leaks across `117` workspace files, and supplied CSV/KB integrity checks passed.

---

## 2. Requires Your Manual Action

- [ ] **Optional manual interactive Chrome walkthrough**: Playwright Chromium (`1440px`, `1024px`, `768px`, `375px`) has already verified all 5 routes, Store bag persistence, 404 fallback, OrderFlow workflows, and both Brew Buddy `Optimized` and `Baseline` modes. Start backend (`uv run uvicorn app.main:app --reload --port 8000`) and frontend (`npm run dev`) in Chrome before recording your walkthrough if you want a visual spot-check on `390px` or real hardware.
- [ ] **Complete human override in `AI_NOTES.md`**: Replace the `[Pending human confirmation]` placeholder under *Decisions Made Against an AI Suggestion* in [AI_NOTES.md](../AI_NOTES.md) with one real decision you made against an AI recommendation.
- [ ] **Optional pricing metadata for ₹ cost calculation**: If you want `Est. cost per 1,000 questions (₹)` computed in `README.md` / `latest_eval.json`, verify `gemini-3.5-flash-lite` pricing on Google AI Studio docs, add `LLM_INPUT_PRICE_PER_M_USD`, `LLM_OUTPUT_PRICE_PER_M_USD`, `LLM_PRICING_SOURCE`, and `LLM_PRICING_DATE` to `.env`, and re-run or compute from the recorded token averages.
- [ ] **Refresh `ai-logs/` after final edits (optional)**: Re-export if you want the E2E and final audit conversation turns appended to `ai-logs/`.
- [ ] **Record demo walkthrough video (5 minutes max)**: Show all three modules running locally, walk through your Part B evaluation comparison table, and explain one real AI mistake caught and fixed.
- [ ] **Configure remote & push to GitHub**: Add `https://github.com/DakshBhavsar007/daily-brew-platform.git` as `origin`, stage and commit verified files, and push after explicit review.

---

## 3. Requires Your Approval

- [ ] **Approve provisional Part B answer-quality grades**: Review [latest_eval_review.md](../backend/evals/results/latest_eval_review.md) — specifically human-review items `q-03` (Optimized `"cafe queries"` mention), `q-12` & `q-14` (Optimized English questions answered in Hinglish), `q-05` (Baseline English answer to Hinglish), and `q-15` (Baseline tracking-access phrasing) — and approve final `Good answers (out of 15)` scores for [README.md](../README.md) and `latest_eval.json`.
- [ ] **Approve final `git add`, `git commit`, and `git push`**: Review `git status` and staged diff (confirming `.env` is excluded) before committing or pushing to GitHub.
