# Assignment Reference & Supplied Materials Inventory

Verified from the 7-page assignment PDF (`Tech Intern: Take-home Assignment`) alongside `.agent/skills/daily-brew-platform/SKILL.md`.

## 1. Status of Original Assignment Materials

- **Assignment PDF**: Read in full (pages 1–7) from the attached conversation PDF. Note: the `.pdf` binary itself is not yet stored as a file inside the repository directory (`docs/`).
- **Supplied Starter Snippets & Datasets Inside the PDF** (to be extracted verbatim when building each module, without altering supplied facts or schemas):
  - **Part B KB entries (`kb-001` to `kb-005`)**: Storage, brewing, health-safety, orders, and caffeine facts (PDF pages 2–3).
  - **Part B starter script (`baseline.py`)**: `load_kb()`, `SYSTEM_PROMPT`, `call_llm(system, user)`, `answer(question)`, and `__main__` evaluation runner writing `results_baseline.json` (PDF pages 3–4).
  - **Part C `orders.csv` sample rows (4 rows)**: Columns `order_id,customer_phone,customer_name,created_at,status,courier,awb,pincode,items,total` (PDF page 6).
  - **Part C `tickets.csv` sample rows (2 rows)**: Columns `ticket_id,customer_phone,created_at,channel,message,status` (PDF page 6).

## 2. Important Schema Note for Future OrderFlow Implementation

- The supplied `orders.csv` sample on PDF page 6 includes `created_at`, **not** a separate `shipped_at` column.
- `SKILL.md` §4.3 explicitly notes: *"Use a genuine shipment date if available. Do not silently treat `created_at` as `shipped_at` unless the sample data explicitly supports that assumption."*
- Notice in the supplied data: `DB10231` (`2026-11-20T10:12:00`, `shipped`) alongside `T501` (`2026-11-26T11:00:00`) is 6 days old at ticket creation. When implementing Part C, we must explicitly choose and document whether `shipped_at` is added as an optional/nullable column in the expanded dataset while keeping the 4 supplied rows intact, or how `created_at` fallback is documented.

## 3. Required Submission Checklist (PDF Pages 1–2, 5–7)

- [ ] `AGENTS.md` at repo root (created)
- [ ] `/ai-logs` with genuine exported AI session transcripts
- [ ] `AI_NOTES.md` with 3 real AI mistakes/sub-optimal suggestions + 1 human decision against an AI suggestion
- [ ] `README.md` with <5 min setup, measured Part B comparison table, 100,000-order indexing answer, and 1-week next-steps roadmap
- [ ] `.env.example` without secrets (created)
- [ ] ≤5 minute walkthrough video showing built features, Part B results table, and 1 caught AI mistake
