"""
Evaluation runner comparing Brew Buddy baseline (full KB) vs. optimized (BM25 top-k).

Usage (from backend/):
  # Inspect retrieval locally without calling an LLM:
  uv run python -m evals.run_eval --dry-run-retrieval

  # Run live evaluation against configured LLM provider (.env):
  uv run python -m evals.run_eval --delay-seconds 1.0
"""

from __future__ import annotations

import argparse
import json
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Sequence

from app.config import Settings, get_settings
from app.services.brew_buddy.baseline import answer_baseline, build_baseline_system_prompt
from app.services.brew_buddy.kb_loader import KBEntry, load_kb_entries
from app.services.brew_buddy.optimized import answer_optimized, build_optimized_system_prompt
from app.services.brew_buddy.retriever import BM25Retriever
from app.services.llm.base import LLMClient, LLMConfigurationError, LLMProviderError
from app.services.llm.providers import build_llm_client


@dataclass(frozen=True)
class EvalQuestion:
    """Single benchmark test item."""

    id: str
    question: str
    category: str
    special_handling: str | None
    expected_kb_ids: list[str]
    expected_criteria: str


@dataclass(frozen=True)
class QuestionRunRecord:
    """Measured outcome of running one question on one mode."""

    question_id: str
    question: str
    mode: str
    answer: str | None
    retrieved_kb_ids: list[str]
    input_tokens: int | None
    output_tokens: int | None
    total_tokens: int | None
    latency_s: float | None
    error: str | None = None


def load_eval_questions(path: Path) -> list[EvalQuestion]:
    """Load and validate the 15-question evaluation set."""
    if not path.exists():
        raise FileNotFoundError(f"Evaluation questions file not found: {path}")

    raw = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw, list):
        raise ValueError("Evaluation questions file must contain a JSON array.")

    questions: list[EvalQuestion] = []
    seen_ids: set[str] = set()

    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            raise ValueError(f"Question #{idx} must be a JSON object.")
        qid = str(item.get("id", "")).strip()
        qtext = str(item.get("question", "")).strip()
        category = str(item.get("category", "")).strip()
        criteria = str(item.get("expected_criteria", "")).strip()
        expected_ids = item.get("expected_kb_ids", [])
        special = item.get("special_handling")

        if not qid or not qtext or not category or not criteria:
            raise ValueError(f"Question #{idx} is missing required non-empty fields.")
        if qid in seen_ids:
            raise ValueError(f"Duplicate question ID: {qid}")
        if not isinstance(expected_ids, list):
            raise ValueError(f"Question {qid} expected_kb_ids must be a list.")

        seen_ids.add(qid)
        questions.append(
            EvalQuestion(
                id=qid,
                question=qtext,
                category=category,
                special_handling=str(special) if special is not None else None,
                expected_kb_ids=[str(x) for x in expected_ids],
                expected_criteria=criteria,
            )
        )

    if len(questions) != 15:
        raise ValueError(f"Expected exactly 15 evaluation questions, found {len(questions)}.")
    return questions


def compute_cost_usd(
    *,
    input_tokens: float,
    output_tokens: float,
    input_price_per_m_usd: float | None,
    output_price_per_m_usd: float | None,
) -> float | None:
    """Compute USD cost using exact per-million token rates, or None if unconfigured."""
    if input_price_per_m_usd is None or output_price_per_m_usd is None:
        return None
    return ((input_tokens / 1_000_000.0) * input_price_per_m_usd) + (
        (output_tokens / 1_000_000.0) * output_price_per_m_usd
    )


def summarize_mode_runs(
    records: Sequence[QuestionRunRecord],
    *,
    input_price_per_m_usd: float | None,
    output_price_per_m_usd: float | None,
    usd_to_inr: float,
) -> dict[str, object]:
    """Aggregate real provider-reported metrics across a mode's runs."""
    succeeded = [r for r in records if r.error is None]
    failed = [r for r in records if r.error is not None]

    in_tokens = [r.input_tokens for r in succeeded if r.input_tokens is not None]
    out_tokens = [r.output_tokens for r in succeeded if r.output_tokens is not None]
    tot_tokens = [r.total_tokens for r in succeeded if r.total_tokens is not None]
    latencies = [r.latency_s for r in succeeded if r.latency_s is not None]

    avg_in = round(sum(in_tokens) / len(in_tokens), 2) if in_tokens else None
    avg_out = round(sum(out_tokens) / len(out_tokens), 2) if out_tokens else None
    avg_total = round(sum(tot_tokens) / len(tot_tokens), 2) if tot_tokens else None
    avg_latency = round(sum(latencies) / len(latencies), 3) if latencies else None

    est_1000_usd: float | None = None
    est_1000_inr: float | None = None
    if avg_in is not None and avg_out is not None:
        per_q_usd = compute_cost_usd(
            input_tokens=avg_in,
            output_tokens=avg_out,
            input_price_per_m_usd=input_price_per_m_usd,
            output_price_per_m_usd=output_price_per_m_usd,
        )
        if per_q_usd is not None:
            est_1000_usd = round(per_q_usd * 1000.0, 4)
            est_1000_inr = round(est_1000_usd * usd_to_inr, 2)

    return {
        "total_questions": len(records),
        "successful_count": len(succeeded),
        "failed_count": len(failed),
        "avg_input_tokens": avg_in,
        "avg_output_tokens": avg_out,
        "avg_total_tokens": avg_total,
        "avg_latency_s": avg_latency,
        "est_cost_per_1000_questions_usd": est_1000_usd,
        "est_cost_per_1000_questions_inr": est_1000_inr,
        "good_answers_out_of_15": None,  # Requires manual human grading against expected criteria.
    }


def run_live_evaluation(
    *,
    settings: Settings,
    llm_client: LLMClient,
    questions: Sequence[EvalQuestion],
    entries: Sequence[KBEntry],
    delay_seconds: float = 0.5,
) -> dict[str, object]:
    """Execute all 15 questions on baseline and optimized modes and compile report."""
    retriever = BM25Retriever(entries)
    baseline_records: list[QuestionRunRecord] = []
    optimized_records: list[QuestionRunRecord] = []

    for mode_name in ("baseline", "optimized"):
        for q in questions:
            rec: QuestionRunRecord | None = None
            for attempt in range(4):
                try:
                    if mode_name == "baseline":
                        reply = answer_baseline(
                            q.question,
                            entries=entries,
                            llm_client=llm_client,
                        )
                    else:
                        reply = answer_optimized(
                            q.question,
                            entries=entries,
                            llm_client=llm_client,
                            retriever=retriever,
                        )
                    tot = (
                        reply.input_tokens + reply.output_tokens
                        if reply.input_tokens is not None and reply.output_tokens is not None
                        else None
                    )
                    rec = QuestionRunRecord(
                        question_id=q.id,
                        question=q.question,
                        mode=mode_name,
                        answer=reply.reply,
                        retrieved_kb_ids=[src.id for src in reply.retrieved_entries],
                        input_tokens=reply.input_tokens,
                        output_tokens=reply.output_tokens,
                        total_tokens=tot,
                        latency_s=reply.latency_s,
                    )
                    break
                except LLMProviderError as exc:
                    is_rate_limit = exc.status_code == 429 or "429" in str(exc)
                    # Only retry transient per-minute rate limits if delay is finite (< 90s); don't hang on daily quota exhaustion.
                    if is_rate_limit and attempt < 3 and "PerDay" not in str(exc):
                        wait_s = (exc.retry_after_s if exc.retry_after_s is not None else 20.0) + 1.0
                        if wait_s <= 75.0:
                            time.sleep(wait_s)
                            continue
                    rec = QuestionRunRecord(
                        question_id=q.id,
                        question=q.question,
                        mode=mode_name,
                        answer=None,
                        retrieved_kb_ids=[],
                        input_tokens=None,
                        output_tokens=None,
                        total_tokens=None,
                        latency_s=None,
                        error=str(exc),
                    )
                    break

            assert rec is not None
            if mode_name == "baseline":
                baseline_records.append(rec)
            else:
                optimized_records.append(rec)

            if delay_seconds > 0:
                time.sleep(delay_seconds)

    baseline_summary = summarize_mode_runs(
        baseline_records,
        input_price_per_m_usd=settings.llm_input_price_per_m_usd,
        output_price_per_m_usd=settings.llm_output_price_per_m_usd,
        usd_to_inr=settings.usd_to_inr,
    )
    optimized_summary = summarize_mode_runs(
        optimized_records,
        input_price_per_m_usd=settings.llm_input_price_per_m_usd,
        output_price_per_m_usd=settings.llm_output_price_per_m_usd,
        usd_to_inr=settings.usd_to_inr,
    )

    return {
        "is_live": True,
        "executed_at_utc": datetime.now(timezone.utc).isoformat(),
        "provider": llm_client.provider_name,
        "model": llm_client.model_name,
        "pricing": {
            "input_price_per_m_usd": settings.llm_input_price_per_m_usd,
            "output_price_per_m_usd": settings.llm_output_price_per_m_usd,
            "usd_to_inr": settings.usd_to_inr,
            "pricing_source": settings.llm_pricing_source or None,
            "pricing_date": settings.llm_pricing_date or None,
            "cost_formula": (
                "((avg_input_tokens / 1_000_000) * input_price_per_m_usd + "
                "(avg_output_tokens / 1_000_000) * output_price_per_m_usd) * usd_to_inr * 1000"
            ),
        },
        "summary": {
            "baseline": baseline_summary,
            "optimized": optimized_summary,
        },
        "records": {
            "baseline": [asdict(r) for r in baseline_records],
            "optimized": [asdict(r) for r in optimized_records],
        },
    }


def inspect_retrieval_locally(
    *,
    questions: Sequence[EvalQuestion],
    entries: Sequence[KBEntry],
) -> None:
    """Dry-run retrieval and prompt character comparison without calling any LLM."""
    retriever = BM25Retriever(entries)
    baseline_chars = len(build_baseline_system_prompt(entries))
    print(f"Loaded {len(entries)} KB entries. Baseline system prompt chars: {baseline_chars}\n")

    for q in questions:
        retrieved = retriever.retrieve(q.question, top_k=3)
        opt_chars = len(build_optimized_system_prompt(retrieved))
        got_ids = [item.entry.id for item in retrieved]
        print(
            f"{q.id} [{q.category}] expected={q.expected_kb_ids} "
            f"retrieved={got_ids} opt_prompt_chars={opt_chars}"
        )


def format_markdown_report(report: dict[str, object]) -> str:
    """Render a clean Markdown summary table from live evaluation output."""
    summary = report["summary"]
    assert isinstance(summary, dict)
    base = summary["baseline"]
    opt = summary["optimized"]
    assert isinstance(base, dict) and isinstance(opt, dict)

    def _fmt(val: object) -> str:
        return "Pending" if val is None else str(val)

    lines = [
        "# Brew Buddy AI — Live Evaluation Summary",
        "",
        f"- **Provider / Model**: `{report['provider']}` / `{report['model']}`",
        f"- **Executed (UTC)**: `{report['executed_at_utc']}`",
        "",
        "| Version | Completed | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) | Good answers (out of 15) |",
        "| :--- | ---: | ---: | ---: | ---: | ---: | ---: |",
        f"| Baseline | {base['successful_count']}/{base['total_questions']} | {_fmt(base['avg_input_tokens'])} | {_fmt(base['avg_output_tokens'])} | {_fmt(base['est_cost_per_1000_questions_inr'])} | {_fmt(base['avg_latency_s'])} | {_fmt(base['good_answers_out_of_15'])} |",
        f"| Optimized (BM25) | {opt['successful_count']}/{opt['total_questions']} | {_fmt(opt['avg_input_tokens'])} | {_fmt(opt['avg_output_tokens'])} | {_fmt(opt['est_cost_per_1000_questions_inr'])} | {_fmt(opt['avg_latency_s'])} | {_fmt(opt['good_answers_out_of_15'])} |",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Brew Buddy 15-question evaluation.")
    parser.add_argument(
        "--dry-run-retrieval",
        action="store_true",
        help="Inspect BM25 retrieval and prompt sizes locally without calling an LLM.",
    )
    parser.add_argument(
        "--check-connection",
        action="store_true",
        help="Send a single minimal live prompt using Brew Buddy settings to verify provider connectivity.",
    )
    parser.add_argument(
        "--delay-seconds",
        type=float,
        default=0.5,
        help="Pause between LLM requests to respect provider rate limits.",
    )
    args = parser.parse_args()

    settings = get_settings()
    entries = load_kb_entries(settings.kb_dir)
    questions = load_eval_questions(settings.eval_questions_path)

    if args.dry_run_retrieval:
        inspect_retrieval_locally(questions=questions, entries=entries)
        return 0

    try:
        llm_client = build_llm_client(settings)
    except LLMConfigurationError as exc:
        print(f"Cannot run live evaluation: {exc}")
        return 1

    if args.check_connection:
        try:
            res = llm_client.generate(
                "Reply with exactly OK.",
                "Connectivity check for Daily Brew Brew Buddy.",
            )
            print(
                f"Connectivity OK: provider={res.provider} model={res.model} "
                f"reply={res.text!r} input_tokens={res.input_tokens} output_tokens={res.output_tokens}"
            )
            return 0
        except LLMProviderError as exc:
            print(f"Connectivity check failed: {exc}")
            return 1

    report = run_live_evaluation(
        settings=settings,
        llm_client=llm_client,
        questions=questions,
        entries=entries,
        delay_seconds=args.delay_seconds,
    )

    out_dir = settings.eval_results_path.parent
    out_dir.mkdir(parents=True, exist_ok=True)
    settings.eval_results_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    md_path = out_dir / "latest_eval.md"
    md_path.write_text(format_markdown_report(report), encoding="utf-8")

    print(f"Saved live evaluation JSON: {settings.eval_results_path}")
    print(f"Saved live evaluation summary: {md_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
