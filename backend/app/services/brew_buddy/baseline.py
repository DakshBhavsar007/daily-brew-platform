"""Preserved baseline Brew Buddy implementation (sends full KB every request)."""

from __future__ import annotations

import time
from typing import Sequence

from app.services.brew_buddy.kb_loader import KBEntry, format_entries_for_prompt
from app.services.brew_buddy.models import BrewBuddyReply, RetrievedKBSource
from app.services.llm.base import LLMClient

# Preserved verbatim from the supplied baseline.py in the assignment PDF.
BASELINE_SYSTEM_PROMPT = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base below. If the answer is not in it, say you are not sure and offer to connect the customer to the support team.
Never give medical advice.

KNOWLEDGE BASE:
{kb}
"""


def build_baseline_system_prompt(entries: Sequence[KBEntry]) -> str:
    """Format the full knowledge base into the preserved baseline prompt."""
    kb_text = format_entries_for_prompt(entries)
    return BASELINE_SYSTEM_PROMPT.format(kb=kb_text)


def answer_baseline(
    question: str,
    *,
    entries: Sequence[KBEntry],
    llm_client: LLMClient,
) -> BrewBuddyReply:
    """Execute the baseline full-KB prompt without retrieval filtering."""
    system_prompt = build_baseline_system_prompt(entries)
    start = time.perf_counter()
    result = llm_client.generate(system_prompt, question)
    latency_s = round(time.perf_counter() - start, 3)

    return BrewBuddyReply(
        reply=result.text,
        mode="baseline",
        retrieved_entries=[
            RetrievedKBSource(
                id=entry.id,
                topic=entry.topic,
                category=entry.category,
                source=entry.source,
                score=None,
            )
            for entry in entries
        ],
        has_kb_match=len(entries) > 0,
        escalated=False,
        needs_order_number=False,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
        latency_s=latency_s,
        provider=result.provider,
        model=result.model,
    )
