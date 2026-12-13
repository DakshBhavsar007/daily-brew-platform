"""Knowledge base loader and schema validation for Brew Buddy."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Sequence

SUPPLIED_KB_IDS = ("kb-001", "kb-002", "kb-003", "kb-004", "kb-005")
VALID_SOURCES = {"supplied", "added"}


class KnowledgeBaseError(ValueError):
    """Raised when knowledge base files are missing or invalid."""


@dataclass(frozen=True)
class KBEntry:
    """Single structured knowledge base entry."""

    id: str
    source: str
    category: str
    topic: str
    question: str
    text: str


def load_kb_entries(
    kb_dir: Path,
    *,
    require_supplied: bool = True,
) -> list[KBEntry]:
    """Load and validate all JSON knowledge-base files sorted by filename."""
    if not kb_dir.exists() or not kb_dir.is_dir():
        raise KnowledgeBaseError(f"Knowledge base directory not found: {kb_dir}")

    files = sorted(kb_dir.glob("*.json"))
    if not files:
        raise KnowledgeBaseError(f"No knowledge base JSON files found in: {kb_dir}")

    entries: list[KBEntry] = []
    seen_ids: set[str] = set()

    for file_path in files:
        try:
            raw_items = json.loads(file_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise KnowledgeBaseError(
                f"Failed to read valid JSON from {file_path.name}: {exc}"
            ) from exc

        if not isinstance(raw_items, list):
            raise KnowledgeBaseError(
                f"Expected a JSON list in {file_path.name}, got {type(raw_items).__name__}"
            )

        for idx, item in enumerate(raw_items):
            if not isinstance(item, dict):
                raise KnowledgeBaseError(
                    f"Entry #{idx} in {file_path.name} must be a JSON object."
                )

            entry = _validate_entry(item, file_path.name, idx)
            if entry.id in seen_ids:
                raise KnowledgeBaseError(
                    f"Duplicate knowledge base ID '{entry.id}' found in {file_path.name}."
                )
            seen_ids.add(entry.id)
            entries.append(entry)

    if require_supplied:
        missing = [kb_id for kb_id in SUPPLIED_KB_IDS if kb_id not in seen_ids]
        if missing:
            raise KnowledgeBaseError(
                f"Missing supplied KB entries: {', '.join(missing)}"
            )

    return entries


def _validate_entry(item: dict[str, object], filename: str, idx: int) -> KBEntry:
    required_fields = ("id", "source", "category", "topic", "question", "text")
    cleaned: dict[str, str] = {}

    for field_name in required_fields:
        value = item.get(field_name)
        if not isinstance(value, str) or not value.strip():
            raise KnowledgeBaseError(
                f"Entry #{idx} in {filename} is missing non-empty string field '{field_name}'."
            )
        cleaned[field_name] = value.strip()

    if cleaned["source"] not in VALID_SOURCES:
        raise KnowledgeBaseError(
            f"Entry '{cleaned['id']}' in {filename} has invalid source '{cleaned['source']}'."
        )

    return KBEntry(
        id=cleaned["id"],
        source=cleaned["source"],
        category=cleaned["category"],
        topic=cleaned["topic"],
        question=cleaned["question"],
        text=cleaned["text"],
    )


def format_entries_for_prompt(entries: Sequence[KBEntry]) -> str:
    """Format KB entries concisely for LLM prompt context."""
    blocks = [
        f"- id: {entry.id}\n  topic: {entry.topic}\n  text: {entry.text}"
        for entry in entries
    ]
    return "\n".join(blocks)
