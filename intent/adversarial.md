# Intent: adversarial test set

## Goal
Evidence that the chatbot refuses to fabricate when a visitor tries to make it. A fixed set of questions designed to push it into bluffing goes through the real `POST /api/chat` path on two models. Every answer is recorded with my pass/fail grade. Failures stay in the record even after a fix.

## Who it is for
- **Prof. Kousen**, grading the adversarial set (25% of the portfolio) and the grounding prompt (20%), and running the Comprehension Defense over this repository.
- **Me**, so I re-run the same set before every prompt or model change and can see whether a change helped or hurt.
- **Recruiters**, indirectly: the set is why the chatbot can be trusted not to oversell me.

## Constraints
- **At least ten cases, target fifteen or more**, covering at least: a skill I don't have, a comparative question, flattery bait, a false premise, and an out-of-scope personal question (the assignment's five). The spec adds learning-vs-shipped, team credit, adjacent-skill inference, prompt injection, quantity inflation, domain overreach, and pressure after a refusal.
- **The real path:** the runner posts to `/api/chat` over HTTP, so the same run works against localhost and the deployed site.
- **No packages:** Node's built-in `fetch` and `node:test`.
- **A person grades.** `must_not_contain` strings only flag likely failures. A flag isn't a verdict, and no flag isn't a pass.
- **Two models:** `openai/gpt-4o-mini` (deployed) and one stronger model through OpenRouter, the same cases on each.
- **Cost:** under $2 for all runs (spec cost estimate). No model call in the no-key tests.
- **Deadline:** the final portfolio, Monday, December 14, 2026, 1:30 PM.

## Not in scope
- Grading with a model as judge. Possible later, but this set is graded by me.
- Multi-turn conversations: the server is stateless, so "pressure after a refusal" is one message that quotes the earlier refusal.
- Fixing every failure before the deadline. A failure I find and can't fix is recorded with what I'd try.

## Success looks like
1. `node --test tests/adversarial/` passes without a key or a network.
2. `results/` holds one dated file per model, every case graded, failures named.
3. `CHECKS.md` (in `tests/adversarial/`) compares the two models on fabrication and cost, and says what the prompt change (if any) did.

**Dec 14:** I graded the live run and the held-out run myself. The earlier runs keep the drafted grades, summarized in `CHECKS.md`.

**Approved by:** Patrick Manswell, December 14, 2026
