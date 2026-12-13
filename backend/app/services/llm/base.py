"""Provider-agnostic LLM interfaces, response models, and errors."""

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class LLMResult:
    """Normalized LLM generation result including provider-reported tokens."""

    text: str
    input_tokens: int | None
    output_tokens: int | None
    model: str
    provider: str


class LLMConfigurationError(RuntimeError):
    """Raised when the configured LLM provider is missing valid credentials."""


class LLMProviderError(RuntimeError):
    """Raised when an upstream LLM API request fails or returns invalid data."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        retry_after_s: float | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.retry_after_s = retry_after_s


class LLMClient(Protocol):
    """Minimal protocol shared by all LLM provider adapters."""

    provider_name: str
    model_name: str

    def generate(self, system_prompt: str, user_message: str) -> LLMResult:
        """Generate a completion given a system prompt and user message."""
        ...
