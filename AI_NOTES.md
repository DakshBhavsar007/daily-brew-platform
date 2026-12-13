# AI Notes

This file records real mistakes, sub-optimal AI suggestions, and human decisions observed during development of **Daily Brew Platform**.

## Mistakes or Sub-Optimal Suggestions Caught

1. **FastAPI `create_app(Settings(...))` failed to propagate injected test settings (`backend/app/main.py`, `backend/app/routers/health.py`)**
   - *What happened*: During initial backend setup, `create_app()` configured CORS middleware from the passed `Settings` object while the `/api/health` route still used `Depends(get_settings)`, which returned the cached global `Settings` (`environment="development"`).
   - *How it was caught & fixed*: Caught immediately on the first `uv run pytest` run when `test_health_endpoint_returns_ok` failed (`'development' != 'test'`). Fixed by storing `resolved_settings` on `app.state.settings` and reading it via `get_app_settings(request)`.

2. **Naive BM25 Hinglish expansion and homonym collisions (`backend/app/services/brew_buddy/retriever.py`)**
   - *What happened*: On the first retrieval dry-run across the 15 evaluation questions, expanding the Hinglish word `"kitne"` to `"caffeine"` pulled `kb-005` onto `q-05` (*"Cold brew kitne din chalega open karne ke baad?"*), and the single shared word `"store"` caused `q-07` (*"Do you have a Daily Brew cafe or physical store I can visit in Bengaluru?"*) to retrieve `kb-001` (*"Store coffee beans"*) and `kb-014` (*"Daily Brew Store"`).
   - *How it was caught & fixed*: Caught by running `evals.run_eval --dry-run-retrieval` and inspecting raw BM25 scores per question. Fixed by removing `"caffeine"` from `"kitne"`, adding relative score pruning (`min_relative_ratio=0.45`), and filtering weak 1-word matches on multi-term queries so `q-07` returned `[]`.

3. **Deprecated Gemini default model, masked HTTP error bodies, and unpaced 429 failures (`backend/app/config.py`, `backend/app/services/llm/providers.py`, `backend/evals/run_eval.py`)**
   - *What happened*: `gemini_model` defaulted to `gemini-2.5-flash`, which returned `HTTP 404` for new Gemini API keys; `_post_json()` discarded the JSON error message (`"gemini API returned HTTP 404."`), hiding Google's deprecation guidance; and after switching to `gemini-3.5-flash-lite`, firing 30 consecutive calls at `0.5s` delay triggered `HTTP 429` rate-limit failures on 13 of 15 optimized queries. Additionally, manual review of live answers revealed that `OPTIMIZED_SYSTEM_PROMPT` nudged two English prompts (`q-12`, `q-14`) into Hinglish replies and introduced `"cafe queries"` on `q-03`.
   - *How it was caught & fixed*: Caught when the developer ran the live evaluation (`run_eval.py`) and reported all 30 HTTP 404 failures, followed by inspecting `latest_eval.json`. Fixed by capturing redacted upstream error messages, updating the default model to `gemini-3.5-flash-lite`, adding `retryDelay` backoff on HTTP 429, surfacing `Completed` (`X/15`) counts in `latest_eval.md`, and documenting the `q-03`/`q-12`/`q-14` output issues in `backend/evals/results/latest_eval_review.md`.

## Decisions Made Against an AI Suggestion

1. **[Pending human confirmation]**: *No verified human override against an AI recommendation could be confirmed from the session transcript alone (requirements and scope boundaries were set upfront rather than overriding an AI proposal). Please replace this placeholder with a genuine decision you made against an AI suggestion during code review, UI inspection, or prompt tuning—and confirm before submission.*
