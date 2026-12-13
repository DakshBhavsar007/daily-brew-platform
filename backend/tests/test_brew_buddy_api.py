"""API tests for Brew Buddy FastAPI endpoints."""

from pathlib import Path
import json
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app
from app.routers.brew_buddy import get_llm_client
from app.services.llm.base import LLMProviderError, LLMResult


class FakeChatLLM:
    provider_name = "mock"
    model_name = "mock-model"

    def generate(self, system_prompt: str, user_message: str) -> LLMResult:
        return LLMResult(
            text="Keep Daily Brew cold brew refrigerated at 2–6°C and finish within 7 days.",
            input_tokens=180 if "RETRIEVED KNOWLEDGE BASE" in system_prompt else 1100,
            output_tokens=22,
            model=self.model_name,
            provider=self.provider_name,
        )


class FailingChatLLM:
    provider_name = "mock"
    model_name = "mock-model"

    def generate(self, system_prompt: str, user_message: str) -> LLMResult:
        raise LLMProviderError("gemini request timed out.")


def test_kb_endpoint_lists_18_entries() -> None:
    app = create_app(get_settings())
    client = TestClient(app)

    res = client.get("/api/brew-buddy/kb")
    assert res.status_code == 200
    body = res.json()
    assert body["total_entries"] == 18
    assert body["supplied_count"] == 5
    assert body["added_count"] == 13


def test_chat_endpoint_supports_optimized_and_baseline_modes() -> None:
    app = create_app(get_settings())
    app.dependency_overrides[get_llm_client] = lambda: FakeChatLLM()
    client = TestClient(app)

    opt_res = client.post(
        "/api/brew-buddy/chat",
        json={"message": "Cold brew kitne din chalega open karne ke baad?", "mode": "optimized"},
    )
    assert opt_res.status_code == 200
    opt_data = opt_res.json()
    assert opt_data["mode"] == "optimized"
    assert opt_data["has_kb_match"] is True
    assert opt_data["usage"]["input_tokens"] == 180
    assert opt_data["usage"]["total_tokens"] == 202
    assert any(item["id"] == "kb-001" for item in opt_data["retrieved_entries"])

    base_res = client.post(
        "/api/brew-buddy/chat",
        json={"message": "Cold brew kitne din chalega open karne ke baad?", "mode": "baseline"},
    )
    assert base_res.status_code == 200
    base_data = base_res.json()
    assert base_data["mode"] == "baseline"
    assert len(base_data["retrieved_entries"]) == 18
    assert base_data["usage"]["input_tokens"] == 1100


def test_chat_endpoint_rejects_blank_message() -> None:
    app = create_app(get_settings())
    app.dependency_overrides[get_llm_client] = lambda: FakeChatLLM()
    client = TestClient(app)

    res = client.post("/api/brew-buddy/chat", json={"message": "   ", "mode": "optimized"})
    assert res.status_code == 422


def test_chat_endpoint_returns_503_when_unconfigured() -> None:
    app = create_app(Settings(llm_provider="gemini", gemini_api_key=""))
    client = TestClient(app)

    res = client.post("/api/brew-buddy/chat", json={"message": "Hello?", "mode": "optimized"})
    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]


def test_chat_endpoint_returns_502_on_provider_failure() -> None:
    app = create_app(get_settings())
    app.dependency_overrides[get_llm_client] = lambda: FailingChatLLM()
    client = TestClient(app)

    res = client.post("/api/brew-buddy/chat", json={"message": "Hello?", "mode": "optimized"})
    assert res.status_code == 502
    assert "timed out" in res.json()["detail"]


def test_evaluation_endpoint_reports_pending_and_completed_states(tmp_path: Path) -> None:
    base_settings = get_settings()
    missing_results = tmp_path / "missing.json"

    app_pending = create_app(
        Settings(
            kb_dir=base_settings.kb_dir,
            eval_questions_path=base_settings.eval_questions_path,
            eval_results_path=missing_results,
            gemini_api_key="",
        )
    )
    res_pending = TestClient(app_pending).get("/api/brew-buddy/evaluation")
    assert res_pending.status_code == 200
    assert res_pending.json()["status"] == "pending_live_evaluation"
    assert res_pending.json()["question_count"] == 15
    assert res_pending.json()["results"] is None

    completed_file = tmp_path / "latest_eval.json"
    completed_file.write_text(
        json.dumps({"is_live": True, "summary": {"baseline": {}, "optimized": {}}}),
        encoding="utf-8",
    )
    app_done = create_app(
        Settings(
            kb_dir=base_settings.kb_dir,
            eval_questions_path=base_settings.eval_questions_path,
            eval_results_path=completed_file,
        )
    )
    res_done = TestClient(app_done).get("/api/brew-buddy/evaluation")
    assert res_done.status_code == 200
    assert res_done.json()["status"] == "completed"
    assert res_done.json()["results"]["is_live"] is True
