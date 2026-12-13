"""Tests for knowledge-base loading, validation, and BM25 retrieval."""

from pathlib import Path
import json
import pytest

from app.config import get_settings
from app.services.brew_buddy.kb_loader import (
    KBEntry,
    KnowledgeBaseError,
    SUPPLIED_KB_IDS,
    load_kb_entries,
)
from app.services.brew_buddy.retriever import BM25Retriever
from evals.run_eval import load_eval_questions


def test_real_kb_preserves_supplied_entries_and_loads_added_entries() -> None:
    settings = get_settings()
    entries = load_kb_entries(settings.kb_dir)

    assert len(entries) == 18
    supplied = [e for e in entries if e.source == "supplied"]
    added = [e for e in entries if e.source == "added"]

    assert [e.id for e in supplied] == list(SUPPLIED_KB_IDS)
    assert len(added) == 13

    by_id = {e.id: e for e in supplied}
    assert "2–6°C" in by_id["kb-001"].text
    assert "7 days" in by_id["kb-001"].text
    assert "12–16 hours" in by_id["kb-002"].text
    assert "Never give medical advice" in by_id["kb-003"].text
    assert "1–2 business days" in by_id["kb-004"].text
    assert "150 mg caffeine" in by_id["kb-005"].text


def test_kb_loader_rejects_duplicate_ids(tmp_path: Path) -> None:
    dup_data = [
        {
            "id": "kb-001",
            "source": "supplied",
            "category": "storage",
            "topic": "storage",
            "question": "Q1?",
            "text": "Text 1",
        },
        {
            "id": "kb-001",
            "source": "added",
            "category": "brewing",
            "topic": "brewing",
            "question": "Q2?",
            "text": "Text 2",
        },
    ]
    (tmp_path / "dup.json").write_text(json.dumps(dup_data), encoding="utf-8")

    with pytest.raises(KnowledgeBaseError, match="Duplicate knowledge base ID"):
        load_kb_entries(tmp_path, require_supplied=False)


def test_kb_loader_requires_supplied_entries_by_default(tmp_path: Path) -> None:
    only_added = [
        {
            "id": "kb-999",
            "source": "added",
            "category": "brewing",
            "topic": "brewing",
            "question": "Q?",
            "text": "Answer",
        }
    ]
    (tmp_path / "only.json").write_text(json.dumps(only_added), encoding="utf-8")

    with pytest.raises(KnowledgeBaseError, match="Missing supplied KB entries"):
        load_kb_entries(tmp_path, require_supplied=True)


def test_kb_loader_rejects_missing_required_field(tmp_path: Path) -> None:
    bad = [
        {
            "id": "kb-001",
            "source": "supplied",
            "category": "storage",
            "topic": "storage",
            "question": "Q?",
            "text": "   ",
        }
    ]
    (tmp_path / "bad.json").write_text(json.dumps(bad), encoding="utf-8")

    with pytest.raises(KnowledgeBaseError, match="missing non-empty string field 'text'"):
        load_kb_entries(tmp_path, require_supplied=False)


def test_bm25_retriever_returns_empty_for_irrelevant_queries() -> None:
    entries = load_kb_entries(get_settings().kb_dir)
    retriever = BM25Retriever(entries)

    assert retriever.retrieve("Who won the IPL?", top_k=3) == []
    assert (
        retriever.retrieve(
            "Do you have a Daily Brew cafe or physical store I can visit in Bengaluru?",
            top_k=3,
        )
        == []
    )


def test_bm25_retriever_handles_hinglish_queries() -> None:
    entries = load_kb_entries(get_settings().kb_dir)
    retriever = BM25Retriever(entries)

    shelf_hits = [
        item.entry.id
        for item in retriever.retrieve(
            "Cold brew kitne din chalega open karne ke baad?", top_k=3
        )
    ]
    assert "kb-001" in shelf_hits

    brew_hits = [
        item.entry.id
        for item in retriever.retrieve(
            "Ghar pe Daily Brew coffee beans se cold brew kaise banayein?", top_k=3
        )
    ]
    assert brew_hits[0] == "kb-002"


def test_bm25_retriever_covers_all_15_eval_questions() -> None:
    settings = get_settings()
    entries = load_kb_entries(settings.kb_dir)
    retriever = BM25Retriever(entries)
    questions = load_eval_questions(settings.eval_questions_path)

    for q in questions:
        retrieved_ids = [item.entry.id for item in retriever.retrieve(q.question, top_k=3)]
        assert len(retrieved_ids) <= 3
        if not q.expected_kb_ids:
            assert retrieved_ids == [], f"{q.id} should not retrieve noise: {retrieved_ids}"
        else:
            for expected_id in q.expected_kb_ids:
                assert expected_id in retrieved_ids, (
                    f"{q.id} expected {expected_id} in {retrieved_ids}"
                )


def test_bm25_does_not_pad_to_top_k_when_only_one_entry_matches() -> None:
    sample_entries = [
        KBEntry(
            id="kb-a",
            source="supplied",
            category="caffeine",
            topic="caffeine",
            question="How much caffeine?",
            text="Cold brew has 150 mg caffeine per bottle.",
        ),
        KBEntry(
            id="kb-b",
            source="added",
            category="orders",
            topic="shipping",
            question="Shipping time?",
            text="Orders ship in 1 to 2 business days.",
        ),
        KBEntry(
            id="kb-c",
            source="added",
            category="storage",
            topic="beans",
            question="Bean storage?",
            text="Store beans away from sunlight.",
        ),
    ]
    retriever = BM25Retriever(sample_entries)
    hits = retriever.retrieve("How much caffeine is in cold brew?", top_k=3)
    assert [h.entry.id for h in hits] == ["kb-a"]
