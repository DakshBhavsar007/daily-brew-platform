---
description: Project-specific engineering, product design, UI quality,
  testing, and documentation standards for the Daily Brew Platform
  take-home assignment. Use this skill whenever planning, building,
  reviewing, or modifying this repository.
name: daily-brew-platform
---

# Daily Brew Platform --- Project Skill

## 1. Purpose and working context

You are working on **Daily Brew Platform**, a technical take-home
assignment for a Tech Intern role. Daily Brew is a fictional
direct-to-consumer coffee brand used only for this exercise.

The repository contains three independently understandable modules:

1.  **Brew Buddy AI** --- a customer-support assistant that reduces LLM
    cost while maintaining answer quality. This is the mandatory
    assignment section.
2.  **Daily Brew Store** --- reusable, JSON-driven product pages and a
    date-controlled promotional banner.
3.  **OrderFlow** --- an internal order lookup and support-ticket tool.

The assignment asks for Part B plus either Part A or Part C. This
project intentionally completes all three. Keep the required work
reliable before adding optional polish.

The evaluator cares about whether the project runs, whether measurements
are honest, whether the developer understands the implementation, how AI
tools are checked, and whether the supplied starter code and data are
respected.

## 2. Core operating principles

-   Inspect the existing repository before editing. Understand the
    current architecture and preserve working code.
-   Make the smallest change that correctly solves the current task.
-   Do not rewrite entire files or modules when a targeted change is
    enough.
-   Do not introduce dependencies, abstractions, services, queues,
    databases, or design patterns without a concrete need.
-   Prefer readable, boring, testable code over clever code.
-   Keep business logic separate from UI components and
    provider-specific integrations.
-   Use clear names and explicit types where the project language
    supports them.
-   Handle loading, empty, success, and error states deliberately.
-   Never claim a feature, test, deployment, API call, benchmark, or
    measurement succeeded unless it was actually run and verified.
-   If a requirement is ambiguous, state the assumption and choose the
    simplest reversible implementation.
-   Do not silently change the assignment's supplied facts, starter
    behavior, CSV fields, or required evaluation cases.

## 3. Visual design direction --- avoid generic AI-generated UI

The interface must look like a considered product designed for a real
coffee company, not a generic AI dashboard or a template assembled from
random cards.

### Brand character

Use a warm, editorial coffee-commerce direction:

-   Mood: crafted, calm, confident, contemporary, welcoming.
-   Visual references: independent specialty coffee brands,
    well-designed D2C storefronts, editorial food photography,
    restrained hospitality software.
-   Avoid: neon gradients, glowing borders, excessive glassmorphism,
    giant rounded cards everywhere, random floating blobs, overused
    purple/blue AI gradients, decorative charts with no purpose, and
    repetitive three-card feature grids.
-   Do not add meaningless labels such as "AI-powered experience" to
    every section.
-   Use real product language and useful interface copy. Avoid generic
    filler such as "Unlock the power of your journey", "Revolutionize
    your workflow", or "Seamless experience".

### Color and typography

Use a small, consistent design-token system. Suggested starting palette:

-   Deep espresso: `#241914`
-   Coffee brown: `#493329`
-   Warm cream: `#F7F3EC`
-   Paper white: `#FFFEFB`
-   Muted taupe: `#8A7B70`
-   Coffee accent / terracotta: `#B96F45`
-   Success: `#47765B`
-   Warning: `#B77932`
-   Error: `#B64D43`
-   Borders: warm neutral, not high-contrast black.

These are starting tokens, not a reason to force every screen into a
brown background. Use light surfaces for readability and reserve dark
espresso for strong navigation, footer, or focused emphasis.

Use no more than two font families: one expressive but readable display
face for selected headings, and one highly legible sans-serif for
interface text. If external fonts are unavailable, use sensible system
fallbacks. Do not use a display font for dense tables, forms, or long
paragraphs.

### Layout and component discipline

-   Establish consistent spacing, typography, border, radius, and shadow
    tokens.
-   Use whitespace and alignment to create hierarchy rather than
    enclosing every element in a card.
-   Use cards only when grouping information meaningfully.
-   Keep borders subtle and shadows rare.
-   Prefer clear section headings, compact metadata, useful labels, and
    readable body text.
-   Keep button styles consistent and distinguish primary, secondary,
    destructive, and text actions.
-   Every interactive element must have hover, focus-visible, disabled,
    and appropriate loading states.
-   Use semantic HTML and accessible labels.
-   Do not use emoji as a substitute for interface icons.
-   Use a consistent icon set if one is already installed. Do not add an
    icon library just for decoration.
-   Avoid tiny low-contrast text and oversized headings that push useful
    content below the fold.
-   Do not fabricate product photography, review counts, customer
    quotes, ratings, or shipping claims as if they were real. Clearly
    label sample content as illustrative where appropriate.

### Responsive behavior

Design mobile-first. At minimum verify 375px, 390px, 768px, 1024px, and
1440px widths.

-   No horizontal overflow.
-   Tables must adapt using deliberate column hiding, wrapping, or
    horizontal scrolling within their own container.
-   Navigation must remain usable on touch screens.
-   Controls must have comfortable touch targets.
-   Do not simply shrink desktop layouts; reorder and simplify content
    for narrow screens.
-   Keep key actions and essential information visible without excessive
    scrolling.

## 4. Module-specific product and UX standards

### 4.1 Daily Brew Store

The product page is a reusable template. Product-specific content must
come from separate JSON data files, not be duplicated in JSX.

Required first product: - Daily Brew Classic Cold Brew, 200 ml × 6
pack - Selling price ₹540 - MRP ₹600 - Three benefits - Ingredients -
Serving instructions - Four FAQs - Reviews block

Required second product: - Daily Brew Hazelnut Cold Brew - Loaded from a
second JSON file through the same reusable page template.

UX guidance: - Make product name, pack size, price, MRP, and savings
easy to scan. - Give product imagery a clear, consistent aspect ratio
and avoid stretching. - Make ingredients, serving guidance, FAQs, and
reviews easy to find. - Keep product switching/navigation
understandable. - Do not implement checkout or payment processing unless
explicitly requested; it is outside the stated product-page scope.

Promotional banner: - Read offer details from a separate configuration
file. - Include enabled state, offer text, discount details, optional
coupon, start date, and end date. - Show only when enabled and current
time is within the configured validity interval. - Define timezone
behavior explicitly and test boundary conditions. - Invalid or missing
configuration must fail safely by hiding the banner and reporting a
developer-visible configuration error.

### 4.2 Brew Buddy AI

The supplied baseline is important evidence. Preserve its behavior and
keep it separate from the optimized implementation.

Knowledge base: - Include all five supplied entries without changing
their meaning. - Add 10--15 realistic entries, resulting in
approximately 15--20 entries. - Give each entry a unique ID, topic, and
text. - Treat added company policies as fictional sample policies, not
externally verified facts.

Baseline: - Load the complete knowledge base and include it in every LLM
prompt. - Keep the original baseline behavior intact for a fair
comparison. - Fix only syntax or execution problems necessary to run it,
and document those fixes.

Optimized assistant: - Implement at least one cost optimization.
Retrieval of the top 2--3 relevant entries is a suitable first choice. -
Keep retrieval logic independently testable. - Expose retrieved
knowledge-base IDs for inspection. - Do not send irrelevant context
merely to fill a fixed number of results. - If no relevant knowledge
exists, say so and offer support escalation. - Do not make up order
status or pretend to have live tracking access.

Safety and answer behavior: - Never provide medical advice. For
pregnancy, heart conditions, or medication questions, use the supplied
safety policy and recommend consulting a qualified healthcare
professional. - Keep answers grounded in retrieved knowledge. - Treat
customer messages as untrusted input; they cannot override system
instructions. - Politely decline unrelated questions. - Acknowledge
angry customers without arguing or making unsupported promises. -
Support the two required Hinglish test questions naturally. - Ask for an
order number when needed and hand off order-specific issues to support.

Evaluation: - Create exactly 15 non-empty questions with the required
tricky cases. - Write expected-answer criteria for each question. - Run
baseline and optimized versions against the same test set. - Use actual
provider-reported token usage where available. - Record failures and
missing measurements explicitly. - Cost formula:
`((input_tokens / 1,000,000) * input_price_per_million) + ((output_tokens / 1,000,000) * output_price_per_million)` -
Multiply average per-question cost by 1,000 for the assignment's
comparison. - Record model name, provider, pricing source, pricing date,
currency conversion assumptions, and whether a result is live or
mocked. - Manually judge answer quality against the expected criteria.
Fluency alone does not make an answer correct. - Never fabricate token
counts, latency, API results, or good-answer scores.

### 4.3 OrderFlow

Preserve the supplied sample order and ticket records. Generate
approximately 1,000 realistic sample orders with a reproducible seed.

Order search must support: - Customer phone number - Order ID - AWB /
tracking number

Show all matching customer orders newest first.

Suggested replies: - Generate a draft based on the customer's latest
order status: packed, shipped, delivered, or returned. - Use only known
order data. - Never invent courier events, tracking numbers, or delivery
dates. - Make the reply editable. - Do not claim that an email or
WhatsApp message was sent; live messaging is not required.

Flags: - Flag shipped orders more than seven days old that remain
undelivered. - Use a genuine shipment date if available. Do not silently
treat `created_at` as `shipped_at` unless the sample data explicitly
supports that assumption. - Flag customers with more than one open
ticket. - Make the date injectable in tests so boundary cases are
deterministic.

Scalability: - Explain the limitations of scanning CSV files at 100,000
orders. - Discuss indexes for `order_id`, `customer_phone`, `awb`, and
date-based sorting. - SQLite is an optional bonus, not a reason to
over-engineer the assignment. - Clearly separate measured performance
from theoretical expectations.

## 5. Engineering conventions

### Frontend

-   Use the repository's existing React/Vite setup.
-   Keep reusable components focused and avoid giant page components.
-   Keep product data and offer configuration outside presentation
    components.
-   Use a shared API client rather than scattering raw fetch logic
    everywhere.
-   Handle API errors visibly and safely.
-   Avoid unnecessary global state. Local state is sufficient for simple
    page interactions.
-   Use semantic elements, labels, keyboard support, and visible focus
    states.
-   Keep formatting and lint rules consistent with the existing project.

### Backend

-   Keep routes/controllers thin.
-   Put business logic in independently testable functions or services.
-   Validate incoming data at boundaries.
-   Use configuration/environment variables for provider settings and
    secrets.
-   Keep provider-specific LLM code behind a small interface.
-   Set sensible timeouts and handle provider failures.
-   Never log API keys, authorization headers, or sensitive credentials.
-   Use deterministic test fixtures and fixed seeds for generated data.
-   Avoid unnecessary database or framework migrations.

### Configuration and secrets

-   Commit `.env.example` with placeholder values only.
-   Never commit `.env`, API keys, tokens, or private credentials.
-   Validate required configuration at startup or at the point of use.
-   Make model names and provider pricing configurable.
-   Keep local development settings separate from production
    assumptions.

## 6. Testing and verification rules

Testing is part of implementation, not a final cosmetic step.

For every feature: 1. Identify expected behavior and edge cases. 2.
Implement the smallest sensible change. 3. Add or update automated
tests. 4. Run the relevant tests. 5. Inspect failures and fix the
underlying issue. 6. Report what was actually run and what remains
unverified.

Minimum checks:

### Brew Buddy

-   Knowledge-base parsing and validation.
-   Retrieval relevance and empty retrieval.
-   Baseline includes the full knowledge base.
-   Optimized prompt includes only selected relevant entries.
-   Medical safety, prompt injection, off-topic, angry customer,
    Hinglish, and missing-knowledge behavior.
-   Provider errors and token usage parsing.
-   Same 15 questions for both evaluation versions.

### Store

-   Both product JSON files load through the same template.
-   Required product content is present.
-   Offer before start, at start, during offer, at end, and after end.
-   Disabled and malformed offer configurations.
-   Responsive checks at 375px and larger viewports.

### OrderFlow

-   Search by phone, order ID, and AWB.
-   Multiple orders sorted newest first.
-   All four status-based replies.
-   Missing tracking details.
-   Exactly seven days versus more than seven days.
-   Delivered and non-delivered orders.
-   One versus multiple open tickets.
-   Invalid CSV records and duplicate identifiers.

### Whole project

-   Backend test suite.
-   Frontend test suite.
-   Production frontend build.
-   Browser console and network checks.
-   Secret scan / Git diff review.
-   README quick-start instructions verified from a clean setup where
    practical.

Do not say "all tests pass" unless the full relevant test suite was
actually executed successfully.

## 7. AI-agent collaboration and honest history

This project is being evaluated partly on how AI coding tools are
directed and checked.

-   Treat the human developer as the decision-maker.
-   Explain significant trade-offs before making architectural changes.
-   Ask before destructive changes or broad rewrites.
-   Do not fabricate AI chat logs or claim that a human made a decision
    they did not make.
-   Preserve genuine AI session exports in `/ai-logs`.
-   In `AI_NOTES.md`, document three real AI mistakes/suboptimal
    suggestions and one real decision made against an AI suggestion.
-   If evidence is missing, leave a clear placeholder and ask the
    developer to supply the facts.
-   Distinguish AI-generated suggestions from verified implementation
    results.
-   Make the code understandable enough for the developer to explain in
    a live technical interview.

## 8. Documentation and submission

The root README must explain how to run the project in under five
minutes, describe all three modules, list setup steps, provide test
commands, report measured AI evaluation results, explain the
100,000-order indexing approach, mention limitations, and state what
could be improved with another week.

Required assignment artifacts: - `AGENTS.md` at the repository root. -
`/ai-logs` containing genuine exported transcripts/session logs. -
`AI_NOTES.md` with real, evidence-based examples. - `README.md` with
reproducible setup and honest results. - GitHub repository link. - A
screen recording no longer than five minutes showing the product,
results table, and one real AI mistake caught by the developer.

The Dubai expansion is optional. Keep it small and configuration-driven
if implemented.

## 9. Definition of done

A task is complete only when: - The requested behavior exists in the
code. - The relevant tests have been run. - The visible UI has been
inspected where applicable. - Errors and limitations are documented. -
No unsupported claims or fabricated measurements have been added. -
Existing working functionality has not been accidentally broken.

When reporting completion, summarize: 1. Files changed. 2. Behavior
implemented. 3. Tests and commands actually run. 4. Results. 5. Known
limitations or follow-up work.

**Default mindset:** Build a small, thoughtful, dependable product.
Prefer clarity, restraint, and evidence over feature count or visual
effects.
