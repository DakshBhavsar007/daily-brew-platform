import type { BrewBuddyMode, RetrievedSource, TokenUsage } from "../../api/brewBuddy";

export interface ChatMessage {
  id: string;
  role: "customer" | "assistant";
  content: string;
  mode?: BrewBuddyMode;
  retrievedEntries?: RetrievedSource[];
  hasKbMatch?: boolean;
  escalated?: boolean;
  needsOrderNumber?: boolean;
  usage?: TokenUsage;
  latencyS?: number;
  model?: string;
}

interface ChatMessageItemProps {
  message: ChatMessage;
}

export function ChatMessageItem({ message }: ChatMessageItemProps) {
  const isCustomer = message.role === "customer";

  if (isCustomer) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-[10px] bg-espresso px-4 py-3 text-sm leading-relaxed text-paper sm:max-w-[75%]">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream/70">
            You
          </p>
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const hasMetadata =
    message.mode !== undefined ||
    (message.retrievedEntries && message.retrievedEntries.length > 0) ||
    message.usage !== undefined;

  return (
    <div className="flex justify-start">
      <div className="max-w-[94%] rounded-[10px] border border-border-warm bg-paper px-4 py-3.5 text-sm leading-relaxed text-espresso sm:max-w-[82%]">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta-dark">
            Brew Buddy
          </span>
          {message.mode && (
            <span className="rounded-full border border-border-warm bg-cream px-2 py-0.5 text-[11px] font-medium text-taupe">
              {message.mode === "optimized" ? "Retrieval" : "Baseline"}
            </span>
          )}
        </div>

        <p className="whitespace-pre-wrap break-words text-coffee">{message.content}</p>

        {message.escalated && (
          <div className="mt-3 rounded-md border border-terracotta/35 bg-sand/70 px-3 py-2 text-xs leading-relaxed text-coffee">
            {message.needsOrderNumber ? (
              <span>
                <strong className="font-semibold text-espresso">Support handoff:</strong>{" "}
                Brew Buddy cannot check live order tracking. Please share your order number
                so the Daily Brew support team can inspect it.
              </span>
            ) : (
              <span>
                <strong className="font-semibold text-espresso">Limited KB match:</strong>{" "}
                This question fell outside the current knowledge base. If you need help with
                something specific, please contact the Daily Brew support team.
              </span>
            )}
          </div>
        )}

        {hasMetadata && (
          <details className="mt-3 border-t border-border-warm pt-2 text-xs text-taupe">
            <summary className="cursor-pointer select-none font-medium text-coffee hover:text-espresso">
              Grounding &amp; token details
            </summary>
            <div className="mt-2 space-y-1.5">
              <div>
                <span className="font-medium text-coffee">KB entries used: </span>
                {message.retrievedEntries && message.retrievedEntries.length > 0 ? (
                  <span>
                    {message.retrievedEntries
                      .map((entry) =>
                        entry.score !== null
                          ? `${entry.id} (${entry.topic}, ${entry.score})`
                          : `${entry.id} (${entry.topic})`,
                      )
                      .join(", ")}
                  </span>
                ) : (
                  <span>None matched</span>
                )}
              </div>
              {message.usage && (
                <div>
                  <span className="font-medium text-coffee">Tokens: </span>
                  <span>
                    in {message.usage.input_tokens ?? "N/A"} · out{" "}
                    {message.usage.output_tokens ?? "N/A"}
                    {message.latencyS !== undefined ? ` · ${message.latencyS}s` : ""}
                    {message.model ? ` · ${message.model}` : ""}
                  </span>
                </div>
              )}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
