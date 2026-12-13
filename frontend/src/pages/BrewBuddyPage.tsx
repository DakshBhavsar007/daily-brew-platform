import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  fetchBrewBuddyEvaluation,
  sendBrewBuddyMessage,
  type BrewBuddyEvalStatus,
  type BrewBuddyMode,
} from "../api/brewBuddy";
import { ChatMessageItem, type ChatMessage } from "../components/brew-buddy/ChatMessageItem";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi there — I'm Brew Buddy, Daily Brew's coffee support assistant. Ask me about storing cold brew or beans, brewing at home, caffeine content, ingredients, or shipping and refund policies.\n\nIf you need a live check on an existing order, share your order number and I'll pass it along for our support team.",
};

const SUGGESTED_QUESTIONS: readonly string[] = [
  "How should I store cold brew once opened?",
  "Cold brew kitne din chalega open karne ke baad?",
  "How much caffeine is in cold brew vs instant coffee?",
  "Where is my order DB10231 right now?",
];

export function BrewBuddyPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<BrewBuddyMode>("optimized");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const [evalStatus, setEvalStatus] = useState<BrewBuddyEvalStatus | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchBrewBuddyEvaluation(controller.signal)
      .then((data) => setEvalStatus(data))
      .catch(() => {
        // Non-blocking metadata call; chat error handling reports backend unavailability if needed.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (
      (messages.length > 1 || isSending) &&
      typeof feedEndRef.current?.scrollIntoView === "function"
    ) {
      feedEndRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, isSending]);

  const submitQuestion = async (rawText: string, appendUserBubble = true) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) {
      return;
    }

    setErrorMessage(null);
    setLastFailedMessage(null);

    if (appendUserBubble) {
      const userMsg: ChatMessage = {
        id: `customer-${Date.now()}`,
        role: "customer",
        content: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
    }

    setIsSending(true);
    try {
      const response = await sendBrewBuddyMessage(trimmed, mode);
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.reply,
        mode: response.mode,
        retrievedEntries: response.retrieved_entries,
        hasKbMatch: response.has_kb_match,
        escalated: response.escalated,
        needsOrderNumber: response.needs_order_number,
        usage: response.usage,
        latencyS: response.latency_s,
        model: response.model,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : "Unable to reach Brew Buddy right now.";
      setErrorMessage(msg);
      setLastFailedMessage(trimmed);
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion(input);
    }
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setErrorMessage(null);
    setLastFailedMessage(null);
  };

  const hasConversation = messages.length > 1;

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-border-warm pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
            Daily Brew Support
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-medium tracking-tight text-espresso sm:text-3xl">
            Brew Buddy
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-coffee">
            Answers grounded in the Daily Brew knowledge base across brewing, storage,
            caffeine, ingredients, and delivery policies.
          </p>
        </div>

        {/* Mode Switcher & Eval Readiness */}
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <div
            role="group"
            aria-label="Assistant retrieval mode"
            className="inline-flex shrink-0 rounded-md border border-border-strong bg-paper p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "optimized"}
              onClick={() => setMode("optimized")}
              className={`min-h-9 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === "optimized"
                  ? "bg-espresso text-paper"
                  : "text-coffee hover:bg-sand"
              }`}
            >
              Optimized (BM25)
            </button>
            <button
              type="button"
              aria-pressed={mode === "baseline"}
              onClick={() => setMode("baseline")}
              className={`min-h-9 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === "baseline"
                  ? "bg-espresso text-paper"
                  : "text-coffee hover:bg-sand"
              }`}
            >
              Baseline (Full KB)
            </button>
          </div>

          {evalStatus && (
            <p className="text-xs text-taupe">
              {evalStatus.status === "completed"
                ? `Live eval recorded (${evalStatus.question_count} questions · ${evalStatus.model})`
                : `15-question eval ready · ${
                    evalStatus.has_valid_api_key
                      ? `Live run pending (${evalStatus.provider})`
                      : "API key not set yet"
                  }`}
            </p>
          )}
        </div>
      </div>

      {/* API Key Warning if backend explicitly reports missing key */}
      {evalStatus && !evalStatus.has_valid_api_key && (
        <div
          role="note"
          className="mt-4 rounded-md border border-warning/40 bg-paper px-4 py-3 text-xs leading-relaxed text-coffee"
        >
          <strong className="font-semibold text-espresso">Live LLM key needed:</strong>{" "}
          Configure <code className="rounded bg-cream px-1 py-0.5">GEMINI_API_KEY</code> or{" "}
          <code className="rounded bg-cream px-1 py-0.5">GROQ_API_KEY</code> in{" "}
          <code className="rounded bg-cream px-1 py-0.5">.env</code> to send live messages.
        </div>
      )}

      {/* Conversation Feed */}
      <div className="mt-6 rounded-[10px] border border-border-warm bg-sand/35">
        <div className="flex items-center justify-between border-b border-border-warm bg-paper px-4 py-3 rounded-t-[10px]">
          <span className="text-xs font-medium text-coffee">
            Support conversation ·{" "}
            <span className="text-taupe">
              {mode === "optimized" ? "Top-k BM25 context" : "Full KB baseline"}
            </span>
          </span>
          {hasConversation && (
            <button
              type="button"
              onClick={handleReset}
              disabled={isSending}
              className="min-h-8 rounded px-2.5 py-1 text-xs font-medium text-coffee transition-colors hover:bg-sand disabled:opacity-50"
            >
              Clear chat
            </button>
          )}
        </div>

        <div
          aria-live="polite"
          className="max-h-[460px] space-y-4 overflow-y-auto px-4 py-5 sm:px-6"
        >
          {messages.map((msg) => (
            <ChatMessageItem key={msg.id} message={msg} />
          ))}

          {isSending && (
            <div className="flex justify-start">
              <div className="rounded-[10px] border border-border-warm bg-paper px-4 py-3 text-sm text-taupe">
                Brew Buddy is checking the knowledge base…
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[10px] border border-error/40 bg-paper px-4 py-3 text-sm text-error"
            >
              <p className="font-medium">Could not get a reply</p>
              <p className="mt-1 text-xs text-coffee">{errorMessage}</p>
              {lastFailedMessage && (
                <button
                  type="button"
                  onClick={() => void submitQuestion(lastFailedMessage, false)}
                  className="mt-2.5 inline-flex min-h-9 items-center rounded-md border border-border-strong bg-cream px-3 py-1.5 text-xs font-medium text-espresso transition-colors hover:bg-sand"
                >
                  Retry message
                </button>
              )}
            </div>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* Suggested Prompts */}
        <div className="border-t border-border-warm bg-cream/70 px-4 py-3 sm:px-6">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe">
            Try asking
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={isSending}
                onClick={() => void submitQuestion(suggestion)}
                className="min-h-9 rounded-full border border-border-strong bg-paper px-3 py-1.5 text-left text-xs font-medium text-coffee transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {/* Message Composer */}
        <form
          onSubmit={handleFormSubmit}
          className="border-t border-border-warm bg-paper p-3 rounded-b-[10px] sm:p-4"
        >
          <label htmlFor="brew-buddy-input" className="sr-only">
            Ask Brew Buddy a question
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
            <textarea
              id="brew-buddy-input"
              rows={2}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSending}
              placeholder="Ask about brewing, storage, caffeine, or delivery policies…"
              className="w-full resize-none rounded-md border border-border-strong bg-cream px-3.5 py-2.5 text-sm text-espresso placeholder:text-taupe disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-espresso px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-coffee disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
