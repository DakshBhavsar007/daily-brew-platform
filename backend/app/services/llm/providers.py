"""HTTP adapters for Gemini and Groq LLM APIs."""

from __future__ import annotations

import httpx

from app.config import Settings
from app.services.llm.base import (
    LLMClient,
    LLMConfigurationError,
    LLMProviderError,
    LLMResult,
)


def _safe_int(value: object) -> int | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    return None


class GeminiClient:
    """Google Gemini REST API client via httpx."""

    provider_name = "gemini"

    def __init__(
        self,
        api_key: str,
        model: str = "gemini-3.5-flash-lite",
        timeout_seconds: float = 30.0,
        temperature: float = 0.2,
        http_client: httpx.Client | None = None,
    ) -> None:
        self._api_key = api_key.strip()
        self.model_name = model
        self._timeout = timeout_seconds
        self._temperature = temperature
        self._http_client = http_client

    def generate(self, system_prompt: str, user_message: str) -> LLMResult:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model_name}:generateContent"
        )
        payload = {
            "systemInstruction": {
                "parts": [{"text": system_prompt}],
            },
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user_message}],
                }
            ],
            "generationConfig": {
                "temperature": self._temperature,
            },
        }
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self._api_key,
        }

        data = _post_json(
            url=url,
            headers=headers,
            payload=payload,
            timeout=self._timeout,
            provider_name=self.provider_name,
            http_client=self._http_client,
        )

        candidates = data.get("candidates")
        if not isinstance(candidates, list) or not candidates:
            raise LLMProviderError("Gemini response did not include any candidates.")

        first = candidates[0]
        parts = first.get("content", {}).get("parts", [])
        text_chunks = [
            part["text"]
            for part in parts
            if isinstance(part, dict)
            and isinstance(part.get("text"), str)
            and part.get("thought") is not True
        ]
        if not text_chunks:
            text_chunks = [
                part["text"]
                for part in parts
                if isinstance(part, dict) and isinstance(part.get("text"), str)
            ]
        answer_text = "\n".join(text_chunks).strip()
        if not answer_text:
            raise LLMProviderError("Gemini returned an empty text response.")

        usage = data.get("usageMetadata")
        input_tokens = None
        output_tokens = None
        if isinstance(usage, dict):
            input_tokens = _safe_int(usage.get("promptTokenCount"))
            candidates_tokens = _safe_int(usage.get("candidatesTokenCount"))
            thoughts_tokens = _safe_int(usage.get("thoughtsTokenCount"))
            if candidates_tokens is not None:
                output_tokens = candidates_tokens + (thoughts_tokens or 0)

        return LLMResult(
            text=answer_text,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            model=self.model_name,
            provider=self.provider_name,
        )


class GroqClient:
    """Groq OpenAI-compatible chat completions client via httpx."""

    provider_name = "groq"

    def __init__(
        self,
        api_key: str,
        model: str = "llama-3.1-8b-instant",
        timeout_seconds: float = 30.0,
        temperature: float = 0.2,
        http_client: httpx.Client | None = None,
    ) -> None:
        self._api_key = api_key.strip()
        self.model_name = model
        self._timeout = timeout_seconds
        self._temperature = temperature
        self._http_client = http_client

    def generate(self, system_prompt: str, user_message: str) -> LLMResult:
        url = "https://api.groq.com/openai/v1/chat/completions"
        payload = {
            "model": self.model_name,
            "temperature": self._temperature,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self._api_key}",
        }

        data = _post_json(
            url=url,
            headers=headers,
            payload=payload,
            timeout=self._timeout,
            provider_name=self.provider_name,
            http_client=self._http_client,
        )

        choices = data.get("choices")
        if not isinstance(choices, list) or not choices:
            raise LLMProviderError("Groq response did not include any choices.")

        message = choices[0].get("message", {})
        answer_text = str(message.get("content", "")).strip()
        if not answer_text:
            raise LLMProviderError("Groq returned an empty text response.")

        usage = data.get("usage")
        input_tokens = None
        output_tokens = None
        if isinstance(usage, dict):
            input_tokens = _safe_int(usage.get("prompt_tokens"))
            output_tokens = _safe_int(usage.get("completion_tokens"))

        return LLMResult(
            text=answer_text,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            model=self.model_name,
            provider=self.provider_name,
        )


def _redact_secrets(text: str, headers: dict[str, str]) -> str:
    """Scrub any header credentials before surfacing diagnostic text."""
    cleaned = text
    for header_name, header_val in headers.items():
        if header_name.lower() in {"authorization", "x-goog-api-key"} and header_val:
            token = header_val.removeprefix("Bearer ").strip()
            for candidate in (header_val, token):
                if candidate:
                    cleaned = cleaned.replace(candidate, "[REDACTED]")
    return cleaned


def _parse_retry_after(response: httpx.Response, body: object) -> float | None:
    """Extract retry delay seconds from HTTP headers or Gemini error details."""
    header_val = response.headers.get("retry-after")
    if header_val:
        try:
            return max(0.0, float(header_val.strip()))
        except ValueError:
            pass

    if isinstance(body, dict):
        err = body.get("error")
        if isinstance(err, dict) and isinstance(err.get("details"), list):
            for item in err["details"]:
                if isinstance(item, dict) and isinstance(item.get("retryDelay"), str):
                    raw_delay = item["retryDelay"].strip().rstrip("s")
                    try:
                        return max(0.0, float(raw_delay))
                    except ValueError:
                        pass
    return None


def _extract_error_detail(
    response: httpx.Response,
    headers: dict[str, str],
) -> tuple[str, float | None]:
    """Extract a concise, credential-safe error message and optional retry delay."""
    detail = ""
    try:
        body: object = response.json()
    except ValueError:
        body = None

    retry_after_s = _parse_retry_after(response, body)

    if isinstance(body, dict):
        err = body.get("error")
        if isinstance(err, dict):
            err_status = err.get("status") or err.get("type")
            err_msg = err.get("message")
            if isinstance(err_msg, str) and err_msg.strip():
                compact_msg = " ".join(err_msg.strip().split())
                if isinstance(err_status, str) and err_status.strip():
                    detail = f"({err_status.strip()}): {compact_msg}"
                else:
                    detail = f": {compact_msg}"
        elif isinstance(body.get("message"), str) and body["message"].strip():
            detail = f": {' '.join(body['message'].strip().split())}"

    if not detail and response.text:
        snippet = " ".join(response.text.strip().split())[:300]
        if snippet:
            detail = f": {snippet}"

    return _redact_secrets(detail, headers)[:600], retry_after_s


def _post_json(
    *,
    url: str,
    headers: dict[str, str],
    payload: dict[str, object],
    timeout: float,
    provider_name: str,
    http_client: httpx.Client | None,
) -> dict[str, object]:
    """Execute an HTTP POST without ever exposing credentials in error messages."""
    try:
        if http_client is not None:
            response = http_client.post(url, headers=headers, json=payload, timeout=timeout)
        else:
            with httpx.Client(timeout=timeout) as client:
                response = client.post(url, headers=headers, json=payload)
    except httpx.TimeoutException as exc:
        raise LLMProviderError(f"{provider_name} request timed out.") from exc
    except httpx.HTTPError as exc:
        raise LLMProviderError(f"{provider_name} network request failed: {type(exc).__name__}.") from exc

    if response.status_code >= 400:
        detail, retry_after_s = _extract_error_detail(response, headers)
        sep = " " if detail.startswith("(") else ""
        msg = f"{provider_name} API returned HTTP {response.status_code}{sep}{detail}"
        if not msg.endswith("."):
            msg += "."
        raise LLMProviderError(
            msg,
            status_code=response.status_code,
            retry_after_s=retry_after_s,
        )

    try:
        parsed = response.json()
    except ValueError as exc:
        raise LLMProviderError(f"{provider_name} returned invalid JSON.") from exc

    if not isinstance(parsed, dict):
        raise LLMProviderError(f"{provider_name} returned an unexpected JSON payload.")
    return parsed


def build_llm_client(settings: Settings) -> LLMClient:
    """Construct the configured LLMClient or raise LLMConfigurationError."""
    provider = settings.llm_provider.strip().lower()

    if provider == "gemini":
        if not settings.has_valid_api_key:
            raise LLMConfigurationError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in .env to enable live replies."
            )
        return GeminiClient(
            api_key=settings.gemini_api_key,
            model=settings.gemini_model,
            timeout_seconds=settings.llm_timeout_seconds,
            temperature=settings.llm_temperature,
        )

    if provider == "groq":
        if not settings.has_valid_api_key:
            raise LLMConfigurationError(
                "Groq API key is not configured. Set GROQ_API_KEY in .env to enable live replies."
            )
        return GroqClient(
            api_key=settings.groq_api_key,
            model=settings.groq_model,
            timeout_seconds=settings.llm_timeout_seconds,
            temperature=settings.llm_temperature,
        )

    raise LLMConfigurationError(
        f"Unsupported LLM_PROVIDER '{settings.llm_provider}'. Expected 'gemini' or 'groq'."
    )
