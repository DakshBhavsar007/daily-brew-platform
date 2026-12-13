import { useState } from "react";
import type { ProductFaq } from "../../types/store";

interface FaqAccordionProps {
  faqs: readonly ProductFaq[];
}

export function FaqAccordion({ faqs }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-border-warm border-y border-border-warm">
      {faqs.map((faq, index) => {
        const isOpen = openIndex === index;
        const panelId = `product-faq-panel-${index}`;

        return (
          <div key={faq.question}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-espresso transition-colors hover:text-terracotta-dark sm:text-base"
              >
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-mono text-base text-taupe"
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            {isOpen && (
              <div
                id={panelId}
                className="pb-4 pr-6 text-sm leading-relaxed text-coffee"
              >
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
