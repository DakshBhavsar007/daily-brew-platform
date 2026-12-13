"""Pydantic request and response schemas for Brew Buddy API endpoints."""

from typing import Literal
from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    """Incoming customer message payload."""

    message: str = Field(..., min_length=1, max_length=1500)
    mode: Literal["optimized", "baseline"] = "optimized"

    @field_validator("message")
    @classmethod
    def _strip_and_require_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty or whitespace only.")
        return cleaned


class RetrievedSourceSchema(BaseModel):
    """Knowledge base entry reference returned for inspection."""

    id: str
    topic: str
    category: str
    source: str
    score: float | None = None


class TokenUsageSchema(BaseModel):
    """Provider-reported token counts (null if omitted by provider)."""

    input_tokens: int | None = None
    output_tokens: int | None = None
    total_tokens: int | None = None


class ChatResponse(BaseModel):
    """Brew Buddy chat response payload."""

    reply: str
    mode: Literal["optimized", "baseline"]
    retrieved_entries: list[RetrievedSourceSchema]
    has_kb_match: bool
    escalated: bool
    needs_order_number: bool
    usage: TokenUsageSchema
    latency_s: float
    provider: str
    model: str


class KBEntrySchema(BaseModel):
    """Single KB entry returned for inspection."""

    id: str
    source: str
    category: str
    topic: str
    question: str
    text: str


class KBListResponse(BaseModel):
    """Full KB inspection payload."""

    total_entries: int
    supplied_count: int
    added_count: int
    entries: list[KBEntrySchema]


class EvalStatusResponse(BaseModel):
    """Evaluation status and recorded live benchmark summary (if executed)."""

    status: Literal["pending_live_evaluation", "completed"]
    question_count: int
    provider: str
    model: str
    has_valid_api_key: bool
    results: dict[str, object] | None = None
