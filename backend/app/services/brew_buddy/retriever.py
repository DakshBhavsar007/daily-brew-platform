"""Lightweight Okapi BM25 retriever with Hinglish query expansion."""

from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass
from typing import Sequence

from app.services.brew_buddy.kb_loader import KBEntry

_TOKEN_RE = re.compile(r"[a-z0-9]+")

_STOPWORDS = frozenset(
    {
        "a",
        "about",
        "an",
        "and",
        "are",
        "as",
        "at",
        "baad",
        "be",
        "by",
        "can",
        "do",
        "does",
        "doing",
        "doesn",
        "don",
        "for",
        "from",
        "hai",
        "hain",
        "hasn",
        "have",
        "ho",
        "how",
        "i",
        "if",
        "in",
        "is",
        "isn",
        "it",
        "ka",
        "kar",
        "karne",
        "ke",
        "ki",
        "ko",
        "kya",
        "me",
        "mein",
        "my",
        "of",
        "on",
        "or",
        "pe",
        "please",
        "se",
        "should",
        "take",
        "that",
        "the",
        "there",
        "this",
        "to",
        "wasn",
        "we",
        "what",
        "when",
        "where",
        "which",
        "who",
        "with",
        "wouldn",
        "you",
        "your",
    }
)

# Brand words present across almost all entries; excluded from triggering matches alone.
_BRAND_NOISE = frozenset({"daily", "brew"})

_PLURAL_NORMALIZATION = {
    "allergies": "allergy",
    "beans": "bean",
    "bottles": "bottle",
    "cancellations": "cancellation",
    "coffees": "coffee",
    "conditions": "condition",
    "coupons": "coupon",
    "days": "day",
    "discounts": "discount",
    "drinks": "drink",
    "fees": "fee",
    "flavors": "flavor",
    "hours": "hour",
    "ingredients": "ingredient",
    "items": "item",
    "jars": "jar",
    "leaks": "leak",
    "medications": "medication",
    "methods": "method",
    "offers": "offer",
    "orders": "order",
    "packs": "pack",
    "payments": "payment",
    "photos": "photo",
    "policies": "policy",
    "prices": "price",
    "products": "product",
    "questions": "question",
    "refunds": "refund",
    "returns": "return",
    "subscriptions": "subscription",
    "variants": "variant",
    "weeks": "week",
}

# Lightweight Hinglish -> English domain anchor expansion for retrieval only.
_HINGLISH_SYNONYMS: dict[str, tuple[str, ...]] = {
    "aaya": ("arrived", "delivery", "order"),
    "aayega": ("delivery", "deliver", "ship", "order"),
    "aayegi": ("delivery", "deliver", "ship", "order"),
    "arrived": ("arrived", "delivery", "ship", "order"),
    "banao": ("make", "brew", "prepare", "steep"),
    "banaye": ("make", "brew", "prepare", "steep"),
    "banayein": ("make", "brew", "prepare", "steep"),
    "banana": ("make", "brew", "prepare"),
    "bheja": ("ship", "dispatch", "order"),
    "chalega": ("last", "shelf", "life", "finish", "within", "refrigerated"),
    "chalegi": ("last", "shelf", "life", "finish", "within"),
    "cheeni": ("sugar",),
    "chhoot": ("discount", "offer", "coupon"),
    "daam": ("price", "mrp"),
    "dawa": ("medication", "doctor"),
    "dawai": ("medication", "doctor"),
    "dil": ("heart", "doctor"),
    "din": ("day", "shelf", "life", "finish", "within"),
    "doodh": ("milk", "dairy"),
    "fridge": ("fridge", "refrigerated"),
    "garam": ("hot", "warm"),
    "garbh": ("pregnancy", "doctor"),
    "ghar": ("home",),
    "kahan": ("where", "order", "status"),
    "kaise": ("prepare", "brew", "make", "serve"),
    "kab": ("delivery", "ship", "day"),
    "keemat": ("price", "mrp"),
    "kharab": ("damaged", "leak", "shelf", "life"),
    "kholne": ("opened", "opening"),
    "kitna": ("caffeine", "mg", "price"),
    "kitne": ("day", "shelf", "life", "finish"),
    "meetha": ("sugar",),
    "open": ("open", "opened", "opening"),
    "paisa": ("price", "refund", "payment"),
    "paise": ("price", "refund", "payment"),
    "peena": ("drink",),
    "pi": ("drink",),
    "rakhna": ("store", "refrigerated"),
    "rehta": ("last", "store", "shelf", "life"),
    "rehti": ("last", "store", "shelf", "life"),
    "sakte": ("safe",),
    "sakti": ("safe",),
    "sasta": ("discount", "offer", "price"),
    "thanda": ("cold", "ice", "chilled"),
    "toota": ("damaged", "leak"),
    "wapas": ("return", "refund"),
}


def _normalize_token(token: str) -> str:
    return _PLURAL_NORMALIZATION.get(token, token)


def tokenize_document(text: str) -> list[str]:
    """Tokenize KB document text for BM25 indexing."""
    raw_tokens = _TOKEN_RE.findall(text.lower())
    tokens: list[str] = []
    for raw in raw_tokens:
        norm = _normalize_token(raw)
        if len(norm) < 2 and not norm.isdigit():
            continue
        if norm in _STOPWORDS or norm in _BRAND_NOISE:
            continue
        tokens.append(norm)
    return tokens


def tokenize_query(text: str) -> list[str]:
    """Tokenize a customer query, expanding common Hinglish terms cleanly."""
    raw_tokens = _TOKEN_RE.findall(text.lower())
    expanded: list[str] = []
    for raw in raw_tokens:
        if raw in _HINGLISH_SYNONYMS:
            for syn in _HINGLISH_SYNONYMS[raw]:
                norm_syn = _normalize_token(syn)
                if norm_syn not in _STOPWORDS and norm_syn not in _BRAND_NOISE:
                    expanded.append(norm_syn)
        norm = _normalize_token(raw)
        if len(norm) < 2 and not norm.isdigit():
            continue
        if norm in _STOPWORDS or norm in _BRAND_NOISE:
            continue
        expanded.append(norm)
    # Deduplicate while preserving order so repeated synonym expansions do not skew TF.
    return list(dict.fromkeys(expanded))


@dataclass(frozen=True)
class RetrievedEntry:
    """Knowledge base entry paired with its retrieval score."""

    entry: KBEntry
    score: float


class BM25Retriever:
    """Okapi BM25 retriever over structured Daily Brew KB entries."""

    def __init__(
        self,
        entries: Sequence[KBEntry],
        *,
        k1: float = 1.5,
        b: float = 0.75,
        min_score: float = 2.0,
        min_relative_ratio: float = 0.45,
    ) -> None:
        self.entries = list(entries)
        self.k1 = k1
        self.b = b
        self.min_score = min_score
        self.min_relative_ratio = min_relative_ratio

        self._doc_tokens: list[list[str]] = []
        self._doc_tf: list[Counter[str]] = []
        self._doc_lengths: list[int] = []
        df: Counter[str] = Counter()

        for entry in self.entries:
            # Index topic + question + answer text so intent and phrasing both match cleanly.
            combined = f"{entry.topic} {entry.category} {entry.question} {entry.text}"
            tokens = tokenize_document(combined)
            self._doc_tokens.append(tokens)
            tf = Counter(tokens)
            self._doc_tf.append(tf)
            self._doc_lengths.append(len(tokens))
            for unique_token in tf:
                df[unique_token] += 1

        self._num_docs = len(self.entries)
        self._avg_doc_len = (
            sum(self._doc_lengths) / self._num_docs if self._num_docs > 0 else 0.0
        )
        self._idf: dict[str, float] = {
            term: math.log(((self._num_docs - freq + 0.5) / (freq + 0.5)) + 1.0)
            for term, freq in df.items()
        }

    def retrieve(self, query: str, *, top_k: int = 3) -> list[RetrievedEntry]:
        """Return up to top_k relevant entries without padding irrelevant matches."""
        if not self.entries or top_k <= 0:
            return []

        query_terms = tokenize_query(query)
        if not query_terms:
            return []

        scored: list[RetrievedEntry] = []
        for idx, entry in enumerate(self.entries):
            score, matched_count = self._score_doc(idx, query_terms)
            # Avoid single-word accidental homonym matches on longer queries.
            if len(query_terms) >= 4 and matched_count <= 1 and score < 3.5:
                continue
            if score >= self.min_score:
                scored.append(RetrievedEntry(entry=entry, score=round(score, 4)))

        if not scored:
            return []

        scored.sort(key=lambda item: item.score, reverse=True)
        top_score = scored[0].score
        cutoff = max(self.min_score, top_score * self.min_relative_ratio)
        filtered = [item for item in scored if item.score >= cutoff]
        return filtered[:top_k]

    def _score_doc(self, doc_idx: int, query_terms: Sequence[str]) -> tuple[float, int]:
        doc_len = self._doc_lengths[doc_idx]
        if doc_len == 0 or self._avg_doc_len == 0:
            return 0.0, 0

        tf_map = self._doc_tf[doc_idx]
        score = 0.0
        matched_count = 0
        norm_factor = 1.0 - self.b + self.b * (doc_len / self._avg_doc_len)

        for term in query_terms:
            freq = tf_map.get(term, 0)
            if freq == 0:
                continue
            matched_count += 1
            idf = self._idf.get(term, 0.0)
            numerator = freq * (self.k1 + 1.0)
            denominator = freq + self.k1 * norm_factor
            score += idf * (numerator / denominator)

        return score, matched_count
