import { fetchJson } from "./client";

export type BrewBuddyMode = "optimized" | "baseline";

export interface RetrievedSource {
  id: string;
  topic: string;
  category: string;
  source: string;
  score: number | null;
}

export interface TokenUsage {
  input_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
}

export interface BrewBuddyChatResponse {
  reply: string;
  mode: BrewBuddyMode;
  retrieved_entries: RetrievedSource[];
  has_kb_match: boolean;
  escalated: boolean;
  needs_order_number: boolean;
  usage: TokenUsage;
  latency_s: number;
  provider: string;
  model: string;
}

export interface BrewBuddyEvalStatus {
  status: "pending_live_evaluation" | "completed";
  question_count: number;
  provider: string;
  model: string;
  has_valid_api_key: boolean;
  results: Record<string, unknown> | null;
}

export function sendBrewBuddyMessage(
  message: string,
  mode: BrewBuddyMode = "optimized",
  signal?: AbortSignal,
): Promise<BrewBuddyChatResponse> {
  return fetchJson<BrewBuddyChatResponse>("/api/brew-buddy/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode }),
    timeoutMs: 30000,
    signal,
  });
}

export function fetchBrewBuddyEvaluation(
  signal?: AbortSignal,
): Promise<BrewBuddyEvalStatus> {
  return fetchJson<BrewBuddyEvalStatus>("/api/brew-buddy/evaluation", {
    signal,
  });
}
