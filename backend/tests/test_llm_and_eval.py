"""Tests for Gemini/Groq adapters, error handling, and 15-question evaluation logic."""

from pathlib import Path
import json
import httpx
import pytest

from app.config import Settings, get_settings
from app.services.llm.base import LLMConfigurationError, LLMProviderError
from app.services.llm.providers import GeminiClient, GroqClient, build_llm_client
from evals.run_eval import (
    QuestionRunRecord,
    compute_cost_usd,
    load_eval_questions,
    summarize_mode_runs,
)


def test_gemini_client_parses_text_and_usage_with_header_auth() -> None:
    captured_headers: dict[str, str] = {}
    captured_url = ""

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal captured_headers, captured_url
        captured_headers = dict(request.headers)
        captured_url = str(request.url)
        return httpx.Response(
            200,
            json={
                "candidates": [
                    {"content": {"parts": [{"text": "Finish opened cold brew in 7 days."}]}}
                ],
                "usageMetadata": {
                    "promptTokenCount": 140,
                    "candidatesTokenCount": 18,
                    "thoughtsTokenCount": 5,
                },
            },
        )

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as http_client:
        client = GeminiClient(
            api_key="test-secret-key",
            model="gemini-3.5-flash-lite",
            http_client=http_client,
        )
        res = client.generate("sys", "user")

    assert "test-secret-key" not in captured_url
    assert captured_headers.get("x-goog-api-key") == "test-secret-key"
    assert res.text == "Finish opened cold brew in 7 days."
    assert res.input_tokens == 140
    assert res.output_tokens == 23
    assert res.provider == "gemini"


def test_gemini_client_skips_thought_parts_when_answer_present() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {"text": "Internal reasoning...", "thought": True},
                                {"text": "Keep refrigerated at 2–6°C."},
                            ]
                        }
                    }
                ],
                "usageMetadata": {"promptTokenCount": 12, "candidatesTokenCount": 7},
            },
        )

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as http_client:
        client = GeminiClient(api_key="test-key", http_client=http_client)
        res = client.generate("sys", "user")

    assert res.text == "Keep refrigerated at 2–6°C."


def test_provider_http_404_surfaces_diagnostic_message_without_secret_leak() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            404,
            json={
                "error": {
                    "code": 404,
                    "message": "Model not found for key super-secret-value.",
                    "status": "NOT_FOUND",
                }
            },
        )

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as http_client:
        client = GeminiClient(api_key="super-secret-value", http_client=http_client)
        with pytest.raises(LLMProviderError) as exc_info:
            client.generate("sys", "user")

    msg = str(exc_info.value)
    assert "404" in msg
    assert "NOT_FOUND" in msg
    assert "Model not found" in msg
    assert "super-secret-value" not in msg
    assert "[REDACTED]" in msg


def test_groq_client_handles_missing_usage_without_fabricating_zero() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Store at 2-6C."}}]},
        )

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as http_client:
        client = GroqClient(api_key="test-groq-key", http_client=http_client)
        res = client.generate("sys", "user")

    assert res.text == "Store at 2-6C."
    assert res.input_tokens is None
    assert res.output_tokens is None


def test_provider_http_error_does_not_leak_api_key() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, json={"error": "rate limited"})

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as http_client:
        client = GeminiClient(api_key="super-secret-value", http_client=http_client)
        with pytest.raises(LLMProviderError) as exc_info:
            client.generate("sys", "user")

    assert "429" in str(exc_info.value)
    assert "super-secret-value" not in str(exc_info.value)


def test_build_llm_client_rejects_placeholder_or_missing_keys() -> None:
    with pytest.raises(LLMConfigurationError):
        build_llm_client(Settings(llm_provider="gemini", gemini_api_key="your_gemini_api_key_here"))

    with pytest.raises(LLMConfigurationError):
        build_llm_client(Settings(llm_provider="groq", groq_api_key=""))


def test_eval_dataset_has_exact_15_questions_and_required_tricky_cases() -> None:
    settings = get_settings()
    questions = load_eval_questions(settings.eval_questions_path)

    assert len(questions) == 15
    categories = [q.category for q in questions]
    assert categories.count("medical") >= 1
    assert any("ipl" in q.question.lower() for q in questions)
    assert "angry-customer" in categories
    assert categories.count("hinglish") == 2
    assert "unanswerable" in categories

    txt_lines = [
        line.strip()
        for line in (Path(settings.eval_questions_path).parent / "questions.txt")
        .read_text(encoding="utf-8")
        .splitlines()
        if line.strip()
    ]
    assert txt_lines == [q.question for q in questions]


def test_eval_cost_formula_and_summary_keep_manual_score_unfabricated() -> None:
    per_q_usd = compute_cost_usd(
        input_tokens=1000,
        output_tokens=200,
        input_price_per_m_usd=0.30,
        output_price_per_m_usd=2.50,
    )
    assert per_q_usd == pytest.approx(0.0003 + 0.0005)

    records = [
        QuestionRunRecord(
            question_id="q-01",
            question="Q1",
            mode="optimized",
            answer="A1",
            retrieved_kb_ids=["kb-001"],
            input_tokens=300,
            output_tokens=50,
            total_tokens=350,
            latency_s=0.5,
        ),
        QuestionRunRecord(
            question_id="q-02",
            question="Q2",
            mode="optimized",
            answer=None,
            retrieved_kb_ids=[],
            input_tokens=None,
            output_tokens=None,
            total_tokens=None,
            latency_s=None,
            error="gemini API returned HTTP 429.",
        ),
    ]

    summary = summarize_mode_runs(
        records,
        input_price_per_m_usd=0.30,
        output_price_per_m_usd=2.50,
        usd_to_inr=85.0,
    )

    assert summary["successful_count"] == 1
    assert summary["failed_count"] == 1
    assert summary["avg_input_tokens"] == 300.0
    assert summary["avg_output_tokens"] == 50.0
    assert summary["good_answers_out_of_15"] is None
    assert summary["est_cost_per_1000_questions_usd"] == pytest.approx(0.215)
