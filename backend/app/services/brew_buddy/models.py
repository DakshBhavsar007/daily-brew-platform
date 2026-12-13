"""Shared data models for Brew Buddy chat responses."""

from dataclasses import dataclass


@dataclass(frozen=True)
class RetrievedKBSource:
    """Metadata describing a knowledge-base entry included in prompt context."""

    id: str
    topic: str
    category: str
    source: str
    score: float | None


@dataclass(frozen=True)
class BrewBuddyReply:
    """Normalized reply output returned by baseline and optimized pipelines."""

    reply: str
    mode: str
    retrieved_entries: list[RetrievedKBSource]
    has_kb_match: bool
    escalated: bool
    needs_order_number: bool
    input_tokens: int | None
    output_tokens: int | None
    latency_s: float
    provider: str
    model: str
