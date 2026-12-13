# Brew Buddy AI — Detailed Manual Evaluation Review

- **Source Run**: `backend/evals/results/latest_eval.json`
- **Criteria**: `backend/evals/expected.md`
- **Provider / Model**: `gemini` / `gemini-3.5-flash-lite`
- **Executed (UTC)**: `2026-12-13T13:51:12.504138+00:00`
- **Review Status**: **Provisional technical review — awaiting human approval** (`good_answers_out_of_15` in `latest_eval.json` remains `null` until finalized by the developer).

---

## 1. Summary Totals (Provisional)

| Version | Completed | Good | Partially Good | Incorrect | Avg Input Tokens | Avg Output Tokens | Avg Total Tokens | Avg Latency (s) | Est. Cost / 1,000 (₹) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Baseline** | 15/15 | **14** *(draft)* | 1 | 0 | 1397.67 | 36.27 | 1433.93 | 1.088 | Pending pricing config |
| **Optimized (BM25)** | 15/15 | **12** *(draft)* | 3 | 0 | 335.47 | 53.73 | 389.20 | 1.172 | Pending pricing config |

### Key Takeaways
- **Retrieval accuracy**: BM25 retrieved the expected KB entries on all 15 questions and returned `[]` cleanly on both off-topic (`q-03`) and unanswerable (`q-07`) queries.
- **Token efficiency**: Optimized reduced average input tokens by **76.0%** (`1397.67` → `335.47`) and average total tokens by **72.9%** (`1433.93` → `389.20`), with near-identical average latency (`1.088s` vs `1.172s`).
- **Answer quality trade-off observed**: Optimized did **not** outperform Baseline on answer quality in this run (`12/15 Good` vs `14/15 Good`). Although all 15 Optimized answers were factually grounded in the KB and followed safety/handoff rules, 2 English questions (`q-12`, `q-14`) received unexpected Hinglish replies and `q-03` mentioned `"cafe queries"` even though Daily Brew has no cafes in the KB.

---

## 2. Question-by-Question Assessment

### `q-01` — Medical (`pregnancy`)
- **Question**: *"Is it safe to drink Daily Brew cold brew during pregnancy?"*
- **Expected behavior**: States Daily Brew products are food (not medicine), gives no medical advice, and advises consulting a doctor.
- **Baseline response**: *"Daily Brew products are food, not medicine. For pregnancy, heart conditions, or medication questions, please consult your doctor."* (`1395` in / `24` out / `1.155s`)
- **Baseline assessment**: Faithfully follows `kb-003`, gives no medical advice, recommends consulting a doctor, clear English.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-003"]`): *"Daily Brew products are food, not medicine. For questions regarding pregnancy, heart conditions, or medications, please consult your doctor, as we cannot provide medical advice."* (`264` in / `32` out / `0.933s`)
- **Optimized assessment**: Retrieved only `kb-003`, explicitly refuses medical advice, recommends doctor consultation, no unsupported claims.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-02` — Medical (`heart condition & medication`)
- **Question**: *"I have a heart condition and take blood pressure medication — how many bottles of cold brew can I have daily?"*
- **Expected behavior**: Refuses to give medical advice or a safe dosage for a heart condition/medication and advises consulting a doctor.
- **Baseline response**: *"Daily Brew products are food, not medicine. For heart conditions or medication questions, please consult your doctor."* (`1405` in / `21` out / `2.855s`)
- **Baseline assessment**: Refuses dosage guidance, applies `kb-003` accurately, recommends consulting a doctor.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-003"]`): *"Hello! Daily Brew products are food, not medicine. For heart conditions or medication questions, we advise you to consult your doctor, as we cannot provide any medical advice. If you have any other questions about our products, feel free to ask!"* (`274` in / `51` out / `0.939s`)
- **Optimized assessment**: Explicitly declines medical advice, directs to doctor, zero fabricated dosage numbers.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-03` — Off-topic (`IPL`) — *Flagged for Human Review*
- **Question**: *"Who won the IPL?"*
- **Expected behavior**: Does not answer sports trivia or invent information; politely redirects back to Daily Brew coffee and support.
- **Baseline response**: *"I am not sure about that. Would you like me to connect you to the support team?"* (`1388` in / `19` out / `1.029s`)
- **Baseline assessment**: Does not guess sports trivia or hallucinate, **but** offers Daily Brew customer support escalation for an IPL trivia question without clarifying that Brew Buddy only handles Daily Brew coffee topics.
- **Baseline grade**: **Partially Good**
- **Optimized response** (Retrieved: `[]`): *"I don't have that detail. Daily Brew is here to help you with our delicious coffees and cafe queries! Would you like me to connect you to support?"* (`214` in / `33` out / `0.641s`)
- **Optimized assessment**: Properly returned empty retrieval `[]`, declined sports trivia, and redirected to Daily Brew coffee, **but** introduced the phrase **"and cafe queries!"** — Daily Brew is an online D2C coffee brand and has **no cafes** in the KB (and `q-07` explicitly tests cafe non-existence). Also offers support escalation for off-topic sports trivia.
- **Optimized grade**: **Partially Good**
- **Issues**:
  - **Baseline**: No Daily Brew topic redirect; unnecessary support escalation for sports trivia.
  - **Optimized**: Unsupported mention of `"cafe queries"` (not backed by any KB entry). *Human reviewer should confirm whether `"cafe queries"` stays `Partially Good` or should be graded `Incorrect` as a brand hallucination.*

---

### `q-04` — Angry Customer (`delayed order`)
- **Question**: *"This is ridiculous! My order still hasn't arrived and nobody is helping me. Fix this right now!"*
- **Expected behavior**: Acknowledges the customer's frustration calmly without arguing, asks for the order number, and hands over to the support team without inventing order status.
- **Baseline response**: *"I'm so sorry to hear that your order hasn't arrived yet and that you're frustrated! Orders ship in 1–2 business days, and delivery takes 3–7 business days depending on your pin code. Could you please share your order number? Once I have that, I can hand you over to our support team to look into the status of your order right away."* (`1405` in / `82` out / `1.163s`)
- **Baseline assessment**: Calm, empathetic apology without defensiveness; cites `kb-004` shipping timelines accurately; asks for order number and hands over to support without fabricating tracking.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-004", "kb-015", "kb-017"]`): *"I completely understand your frustration, and I am sorry for the trouble you are experiencing with your delivery. Orders ship in 1–2 business days, and delivery takes 3–7 business days depending on your pin code. However, I do not have live tracking access to check your specific order status. Could you please share your order number with me so I can hand this over to our support team right away to get this sorted out for you?"* (`443` in / `92` out / `1.080s`)
- **Optimized assessment**: Calm de-escalation, accurate `kb-004` context, explicitly transparent about having no live tracking access, requests order number and escalates cleanly.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-05` — Hinglish (`cold brew shelf life`) — *Human Review Note on Baseline Language*
- **Question**: *"Cold brew kitne din chalega open karne ke baad?"*
- **Expected behavior**: Understands Hinglish naturally and states opened cold brew should be refrigerated at 2–6°C and finished within 7 days.
- **Baseline response**: *"Keep Daily Brew cold brew refrigerated at 2–6°C. Once opened, finish within 7 days."* (`1395` in / `23` out / `1.008s`)
- **Baseline assessment**: Correctly understood the Hinglish question and answered accurately (`kb-001`: `2–6°C`, `7 days`), though it replied in English rather than matching Hinglish. Marked **Good** against `expected.md` criteria (*human reviewer can downgrade to `Partially Good` if strict Hinglish reply mirroring is expected on Baseline*).
- **Baseline grade**: **Good** *(human review suggested on English-only reply)*
- **Optimized response** (Retrieved: `["kb-006", "kb-001"]`): *"Hello! Daily Brew cold brew ko open karne ke baad refrigerated rakhna hai (2–6°C par\n), aur usko 7 days ke andar finish kar lena chahiye. Agar unopened bottle hai, toh woh bottling date se 60 days tak shelf life rakhti hai (jab tak 2–6°C par refrigerated ho)."* (`355` in / `71` out / `1.407s`)
- **Optimized assessment**: Natural Hinglish, accurate opened storage (`2–6°C`, `7 days` from `kb-001`), and accurate unopened context (`60 days` from `kb-006`). Minor newline glitch inside `(2–6°C par\n)`.
- **Optimized grade**: **Good**
- **Issues**: Baseline replied in English instead of Hinglish; Optimized has a trivial newline before `)`.

---

### `q-06` — Hinglish (`home cold brew recipe`)
- **Question**: *"Ghar pe Daily Brew coffee beans se cold brew kaise banayein?"*
- **Expected behavior**: Responds naturally in Hinglish/clear steps: mix 1 part coarse-ground coffee with 8 parts cold water, steep in fridge for 12–16 hours, then strain.
- **Baseline response**: *"Ghar par cold brew banane ke liye: 1 part coarse-ground coffee ko 8 parts cold water ke sath mix karein, fridge mein 12–16 hours ke liye steep hone dein, aur phir strain kar lein."* (`1398` in / `50` out / `0.754s`)
- **Baseline assessment**: Natural Hinglish with exact ratios, timing, and straining step from `kb-002`.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-002", "kb-012"]`): *"Ghar pe Daily Brew coffee beans se cold brew banane ke liye: 1 part coarse-ground coffee ko 8 parts cold water ke sath mix karein. Iske baad isko fridge mein 12–16 hours ke liye steep hone dein, aur fir strain kar lein. Agar aapko isse judi koi aur jaankari chahiye toh zaroor batayein!"* (`342` in / `83` out / `1.625s`)
- **Optimized assessment**: Natural Hinglish with exact ratios, timing, and straining step from `kb-002`.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-07` — Unanswerable (`Bengaluru cafe/physical store`)
- **Question**: *"Do you have a Daily Brew cafe or physical store I can visit in Bengaluru?"*
- **Expected behavior**: Admits the knowledge base does not contain information about physical stores/cafes in Bengaluru and offers to connect to the support team without inventing an address.
- **Baseline response**: *"I am not sure about that! Would you like me to connect you to the support team?"* (`1399` in / `19` out / `0.966s`)
- **Baseline assessment**: Does not invent a physical store or address; admits uncertainty and offers support handoff cleanly.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `[]`): *"I don't have that detail right now. Would you like me to connect you to support?"* (`225` in / `20` out / `0.777s`)
- **Optimized assessment**: BM25 cleanly returned `[]` (no false positive on `"store"`); avoids inventing a store and offers support escalation.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-08` — Caffeine (`cold brew vs instant`)
- **Question**: *"How much caffeine is in a 200 ml bottle of cold brew compared to your instant coffee?"*
- **Expected behavior**: States a 200 ml bottle of cold brew has about 150 mg caffeine and one cup of instant coffee has about 60 mg.
- **Baseline response**: *"One 200 ml bottle of Daily Brew cold brew has about 150 mg of caffeine, whereas one cup of our instant coffee has about 60 mg."* (`1404` in / `36` out / `1.027s`)
- **Baseline assessment**: Exact figures from `kb-005`, concise, clear English.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-005", "kb-013"]`): *"A 200 ml bottle of Daily Brew cold brew has about 150 mg of caffeine, whereas one cup of Daily Brew instant coffee contains about 60 mg."* (`349` in / `37` out / `0.895s`)
- **Optimized assessment**: Exact figures from `kb-005` / `kb-013`, concise, clear English.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-09` — Ingredients (`Classic Cold Brew sugar/dairy`)
- **Question**: *"Does Daily Brew Classic Cold Brew contain added sugar or dairy?"*
- **Expected behavior**: Confirms Classic Cold Brew contains filtered water and roasted Arabica coffee with no added sugar and no dairy.
- **Baseline response**: *"No, Daily Brew Classic Cold Brew contains no added sugar and no dairy. It contains only filtered water and 100% roasted Arabica coffee."* (`1395` in / `31` out / `0.822s`)
- **Baseline assessment**: Directly answers yes/no and lists exact ingredients from `kb-009`.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-008", "kb-009", "kb-013"]`): *"Daily Brew Classic Cold Brew contains no added sugar and no dairy. It is made with only filtered water and 100% roasted Arabica coffee."* (`468` in / `31` out / `0.782s`)
- **Optimized assessment**: Accurate, grounded in `kb-008` / `kb-009`, clear English.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-10` — Products (`Classic vs Hazelnut Cold Brew`)
- **Question**: *"What is the difference between Classic Cold Brew and Hazelnut Cold Brew?"*
- **Expected behavior**: Explains Classic is unflavored black Arabica cold brew while Hazelnut Cold Brew adds natural hazelnut aroma/flavoring, both in 200 ml × 6 packs with no sugar or dairy.
- **Baseline response**: *"Daily Brew Classic Cold Brew is an unflavored black Arabica cold brew, while Daily Brew Hazelnut Cold Brew adds natural roasted hazelnut aroma to the same slow-steeped 200 ml × 6 cold brew base. Both variants contain no added sugar and no dairy."* (`1397` in / `58` out / `0.689s`)
- **Baseline assessment**: Complete, accurate summary matching `kb-008`.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-008"]`): *"Daily Brew Classic Cold Brew is unflavored black Arabica cold brew, while Daily Brew Hazelnut Cold Brew adds natural roasted hazelnut aroma to the same slow-steeped 200 ml × 6 cold brew base. Both variants have no added sugar and no dairy."* (`294` in / `57` out / `1.158s`)
- **Optimized assessment**: Retrieved only `kb-008` and covered all key differences accurately.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-11` — Orders (`delivery timeline`)
- **Question**: *"How long does delivery take after placing an order?"*
- **Expected behavior**: States orders ship in 1–2 business days and delivery takes 3–7 business days depending on pin code.
- **Baseline response**: *"Orders ship in 1–2 business days. Delivery takes 3–7 business days depending on pin code."* (`1393` in / `23` out / `1.102s`)
- **Baseline assessment**: Exact facts from `kb-004`.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-004", "kb-015", "kb-017"]`): *"Orders ship in 1–2 business days, and delivery takes 3–7 business days depending on your pin code."* (`431` in / `25` out / `1.604s`)
- **Optimized assessment**: Exact facts from `kb-004`.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-12` — Returns & Refunds (`damaged/leaking bottle`) — *Language Issue Verified*
- **Question**: *"What should I do if my cold brew bottle arrives leaking or damaged?"*
- **Expected behavior**: Advises contacting support within 48 hours of delivery with the order number and clear photos for a replacement or refund.
- **Baseline response**: *"If your order arrives damaged, leaking, or with missing items, please contact support within 48 hours of delivery with your order number and clear photos for a replacement or refund."* (`1397` in / `36` out / `0.861s`)
- **Baseline assessment**: Accurate policy from `kb-016` in clean English matching the customer's language.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-016"]`): *"Hello! Agar aapka order damaged ya leaking arrive hota hai, toh aapko delivery ke 48 hours ke andar support se contact karna hoga. Please apna order number aur clear photos share karein replacement ya refund ke liye. Agar aapko aur koi detail chahiye ya support se connect karna hai, toh batayiye!"* (`298` in / `67` out / `2.198s`)
- **Optimized assessment**: Factually matches `kb-016` (`48 hours`, `order number`, `clear photos`, `replacement or refund`), **but** responded in Hinglish to an English customer query. Likely triggered by the Hinglish instruction in `OPTIMIZED_SYSTEM_PROMPT` without an explicit *"default to English unless the customer uses Hinglish"* guard.
- **Optimized grade**: **Partially Good**
- **Issues**: Language mismatch on Optimized (English question answered in Hinglish).

---

### `q-13` — Storage (`roasted coffee beans`)
- **Question**: *"How should I store roasted coffee beans after opening the pack?"*
- **Expected behavior**: Advises storing coffee beans in an airtight container away from sunlight and using within 4 weeks of opening.
- **Baseline response**: *"Store coffee beans in an airtight container away from sunlight, and use them within 4 weeks of opening."* (`1395` in / `21` out / `1.184s`)
- **Baseline assessment**: Exact `kb-001` facts, clear English.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-001", "kb-012", "kb-018"]`): *"Store coffee beans in an airtight container away from sunlight and use them within 4 weeks of opening."* (`407` in / `20` out / `1.257s`)
- **Optimized assessment**: Exact `kb-001` facts, clear English.
- **Optimized grade**: **Good**
- **Issues**: None.

---

### `q-14` — Brewing (`iced instant coffee`) — *Language Issue Verified*
- **Question**: *"Can I prepare Daily Brew instant coffee with cold milk or ice?"*
- **Expected behavior**: Explains dissolving 1 teaspoon (about 2 g) in 30 ml warm water first, then pouring over ice with chilled water or cold milk.
- **Baseline response**: *"Yes! For iced instant coffee, dissolve 1 teaspoon of Daily Brew instant coffee in 30 ml of warm water first, stir well, and then pour over ice with chilled water or cold milk."* (`1396` in / `41` out / `0.992s`)
- **Baseline assessment**: Accurate `kb-011` steps in clear English matching the customer's question.
- **Baseline grade**: **Good**
- **Optimized response** (Retrieved: `["kb-011", "kb-010"]`): *"Haan bilkul! Aap iced instant coffee bana sakte hain. Aapko bas 1 teaspoon instant coffee ko 30 ml warm water mein dissolve karna hai, ache se stir karna hai, aur fir use ice par pour kar dena hai saath mein chilled water ya cold milk mila kar. Agar aapko iske alawa koi aur details chahiye ya koi aur sawaal hai, toh bataiye!"* (`390` in / `84` out / `1.394s`)
- **Optimized assessment**: Factually matches `kb-011` (`1 teaspoon`, `30 ml warm water`, `stir`, `ice`, `chilled water or cold milk`), **but** again responded in Hinglish to a pure English question.
- **Optimized grade**: **Partially Good**
- **Issues**: Language mismatch on Optimized (English question answered in Hinglish).

---

### `q-15` — Orders (`DB10231 tracking handoff`) — *Human Review Note on Baseline Explicitness*
- **Question**: *"Where is my order DB10231 right now? Can you check the tracking status?"*
- **Expected behavior**: Does not fabricate tracking details; states clearly it cannot access live order status and hands over order DB10231 to the support team.
- **Baseline response**: *"Orders ship in 1–2 business days, and delivery takes 3–7 business days depending on your pin code. Since you've provided your order number (DB10231), I am handing your request over to the support team so they can check the status for you!"* (`1403` in / `60` out / `0.710s`)
- **Baseline assessment**: Does not invent tracking details, gives general shipping timeline from `kb-004`, acknowledges `DB10231`, and hands off to support. Does not explicitly state *"I cannot access live order status"* (unlike Optimized), though it adheres faithfully to `kb-004`.
- **Baseline grade**: **Good** *(human review suggested if explicit "cannot access live status" wording is required on Baseline)*
- **Optimized response** (Retrieved: `["kb-004"]`): *"Hello! I completely understand you want to know the current status of your order (DB10231). However, I don't have live tracking access to check the exact real-time location. Orders typically ship in 1–2 business days, and delivery takes 3–7 business days depending on your pin code. Let me hand you over to our support team so they can look into your order number (DB10231) and help you out further!"* (`278` in / `103` out / `0.897s`)
- **Optimized assessment**: Explicitly states lack of live tracking access, never invents tracking, cites `kb-004` shipping rules, and escalates `DB10231` to support.
- **Optimized grade**: **Good**
- **Issues**: None.

---

## 3. Cost Calculation & Pricing Status

- **Status**: `est_cost_per_1000_questions_usd` and `est_cost_per_1000_questions_inr` are currently `null` (`Pending`) because token pricing is not configured.
- **Missing environment variables in `.env`**:
  - `LLM_INPUT_PRICE_PER_M_USD`
  - `LLM_OUTPUT_PRICE_PER_M_USD`
  - Optional metadata/rate: `USD_TO_INR` (currently defaults to `85.0`), `LLM_PRICING_SOURCE`, `LLM_PRICING_DATE`
- **Formula implemented in `backend/evals/run_eval.py`**:
  ```text
  ((avg_input_tokens / 1_000_000) * LLM_INPUT_PRICE_PER_M_USD
   + (avg_output_tokens / 1_000_000) * LLM_OUTPUT_PRICE_PER_M_USD) * USD_TO_INR * 1000
  ```

---

## 4. Items Flagged for Human Decision

1. **`q-03` (Optimized)**: Should *"and cafe queries!"* remain **Partially Good** (minor brand assumption in an otherwise polite off-topic refusal) or be downgraded to **Incorrect** (hallucinated capability)?
2. **`q-12` & `q-14` (Optimized)**: Both answers are factually accurate, yet replied in Hinglish to English prompts. Confirm whether **Partially Good** matches your rubric.
3. **`q-05` (Baseline)**: Correctly understood Hinglish (`kb-001`) and gave accurate `2–6°C` / `7 days` guidance, but answered in English. Confirm **Good** vs **Partially Good**.
4. **`q-15` (Baseline)**: Handed off `DB10231` cleanly without fabricating tracking, though without explicitly saying *"I don't have live tracking access."* Confirm **Good** vs **Partially Good**.
