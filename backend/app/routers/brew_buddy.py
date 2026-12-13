"""FastAPI routes for Brew Buddy AI chat, KB inspection, and evaluation status."""

from __future__ import annotations

import json
from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.config import Settings, get_settings
from app.schemas.brew_buddy import (
    ChatRequest,
    ChatResponse,
    EvalStatusResponse,
    KBEntrySchema,
    KBListResponse,
    RetrievedSourceSchema,
    TokenUsageSchema,
)
from app.services.brew_buddy.baseline import answer_baseline
from app.services.brew_buddy.kb_loader import KnowledgeBaseError, load_kb_entries
from app.services.brew_buddy.optimized import answer_optimized
from app.services.llm.base import (
    LLMClient,
    LLMConfigurationError,
    LLMProviderError,
)
from app.services.llm.providers import build_llm_client

router = APIRouter(prefix="/api/brew-buddy", tags=["brew-buddy"])


def get_app_settings(request: Request) -> Settings:
    """Return app-scoped settings if set on app.state, else global settings."""
    return getattr(request.app.state, "settings", get_settings())


def get_llm_client(settings: Settings = Depends(get_app_settings)) -> LLMClient:
    """Build the configured LLM client (injectable in tests)."""
    try:
        return build_llm_client(settings)
    except LLMConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("/kb", response_model=KBListResponse)
def list_knowledge_base(
    settings: Settings = Depends(get_app_settings),
) -> KBListResponse:
    """List all validated KB entries distinguishing supplied vs added records."""
    try:
        entries = load_kb_entries(settings.kb_dir)
    except KnowledgeBaseError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    supplied_count = sum(1 for item in entries if item.source == "supplied")
    added_count = sum(1 for item in entries if item.source == "added")

    return KBListResponse(
        total_entries=len(entries),
        supplied_count=supplied_count,
        added_count=added_count,
        entries=[
            KBEntrySchema(
                id=item.id,
                source=item.source,
                category=item.category,
                topic=item.topic,
                question=item.question,
                text=item.text,
            )
            for item in entries
        ],
    )


@router.post("/chat", response_model=ChatResponse)
def chat_with_brew_buddy(
    payload: ChatRequest,
    settings: Settings = Depends(get_app_settings),
    llm_client: LLMClient = Depends(get_llm_client),
) -> ChatResponse:
    """Answer a customer question using either optimized retrieval or baseline full KB."""
    try:
        entries = load_kb_entries(settings.kb_dir)
    except KnowledgeBaseError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    try:
        if payload.mode == "baseline":
            reply = answer_baseline(
                payload.message,
                entries=entries,
                llm_client=llm_client,
            )
        else:
            reply = answer_optimized(
                payload.message,
                entries=entries,
                llm_client=llm_client,
            )
    except LLMConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except LLMProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    total_tokens: int | None = None
    if reply.input_tokens is not None and reply.output_tokens is not None:
        total_tokens = reply.input_tokens + reply.output_tokens

    return ChatResponse(
        reply=reply.reply,
        mode=payload.mode,  # type: ignore[arg-type]
        retrieved_entries=[
            RetrievedSourceSchema(
                id=src.id,
                topic=src.topic,
                category=src.category,
                source=src.source,
                score=src.score,
            )
            for src in reply.retrieved_entries
        ],
        has_kb_match=reply.has_kb_match,
        escalated=reply.escalated,
        needs_order_number=reply.needs_order_number,
        usage=TokenUsageSchema(
            input_tokens=reply.input_tokens,
            output_tokens=reply.output_tokens,
            total_tokens=total_tokens,
        ),
        latency_s=reply.latency_s,
        provider=reply.provider,
        model=reply.model,
    )


@router.get("/evaluation", response_model=EvalStatusResponse)
def get_evaluation_status(
    settings: Settings = Depends(get_app_settings),
) -> EvalStatusResponse:
    """Return evaluation status and recorded live benchmark results when present."""
    question_count = 0
    if settings.eval_questions_path.exists():
        raw_questions = json.loads(
            settings.eval_questions_path.read_text(encoding="utf-8")
        )
        if isinstance(raw_questions, list):
            question_count = len(raw_questions)

    results_payload: dict[str, object] | None = None
    if settings.eval_results_path.exists():
        parsed = json.loads(settings.eval_results_path.read_text(encoding="utf-8"))
        if isinstance(parsed, dict):
            results_payload = parsed

    eval_status = (
        "completed" if results_payload is not None else "pending_live_evaluation"
    )

    return EvalStatusResponse(
        status=eval_status,
        question_count=question_count,
        provider=settings.llm_provider,
        model=settings.active_model,
        has_valid_api_key=settings.has_valid_api_key,
        results=results_payload,
    )
