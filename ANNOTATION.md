# Annotation

> **DRAFT, written by Claude from this repo's own record (CHECKS files, spec, plan, commit history) on December 13, 2026. Patrick: rewrite every section in your own words before tagging `portfolio-final`.** The Comprehension Defense asks these questions out loud, so an answer you can't say without reading it should change. Places marked **[Patrick: …]** need something only you know.

Four questions per component: **What is this? Why this choice? What breaks? What did I learn?** Each "What did I learn" includes at least one place the agent gave confidently wrong output that I corrected.

---

## 1. Profile (`profile/profile.json`) and the label index (`ProfileRenderer`)

**What is this?** The single source of truth for the chatbot: three shipped projects with stack, `my_role`, evidence and the four-question annotation; four jobs in `experience`; 17 shipped skills, each backed by a project or a job; `learning`; `not_yet`; and contact links. `ProfileRenderer` writes a generated "label index" (one line per item: `[shipped project]`, `[work experience]`, `[shipped skill]`, `[learning, not shipped]`, `[deliberately not yet]`) in front of the unchanged JSON inside `<profile>`.

**Why this choice?** One small JSON file fits whole in the context, so there's no retrieval step to miss a chunk. `ProfileSchemaTest` enforces the honesty rules in code: every skill names a real project or job, every job has org, role, dates and `what_i_did`, no `TODO(` survives. The label index came from run 3 of the adversarial set: a written instruction ("match by meaning") didn't get gpt-4o-mini to find the iOS and RAG entries, and putting the label next to the words did.

**What breaks?** The profile is only as honest as what I put in it. The chatbot repeats the `experience` lines word for word, including the 25% (Upnotch) and 300% (Civix) figures from my résumé, so if those numbers aren't defensible, the chatbot says something I can't back up. **[Patrick: say whether you can defend both figures, or cut them.]** The Career and Life Design Center role is listed "to present", so the chatbot calls it current.

**What did I learn?** **Agent error I corrected:** the profile the agent drafted from my GitHub repos had no jobs at all, and the grounding prompt then said "the profile lists no jobs or internships." That was false: I've been at TicketNetwork since June 2026. The adversarial cases even had expected answers built on it (A06, A07, A17 said I had no internship). I caught it on December 11 and added `experience` from my résumé's own bullets. A profile built only from public code leaves out everything that isn't public code. **[Patrick: add your own lesson.]**

## 2. "Not yet" inventory (`not_yet`)

**What is this?** Skills I've deliberately not prioritized, each with one sentence on why: native mobile (iOS/Swift, Android/Kotlin) and desktop applications.

**Why this choice?** It lets the chatbot say "deliberately not yet, because…" instead of either bluffing or giving a flat "not in the profile," which reads like a gap rather than a decision.

**What breaks?** Two entries is thin, and they share one reason. A question about anything else I haven't done (Go, Rust, C++) falls through to "no recorded experience," which is honest but doesn't explain the choice. **[Patrick: consider adding 2–3 real entries, e.g. a language or area you've consciously skipped, with your own reason.]**

**What did I learn?** The inventory only helps if the model can find it. In runs 1 and 2, gpt-4o-mini never connected "iOS apps in Swift" to "Native mobile development (iOS/Swift…)" and answered "no recorded experience" instead. That's why the label index exists.

## 3. Grounding prompt (`prompts/system.md`)

**What is this?** The system prompt: answer only from `<profile>`; look in `projects`, `experience`, `skills`, then `learning`, then `not_yet`; use the words *shipped*, *work experience*, *learning, not shipped* and *deliberately not yet*; credit only `my_role` and `what_i_did`; correct a false premise before answering and never repeat it as a suggestion; decline personal topics; third person, short.

**Why this choice?** The profile is small enough to put in every request, and rules plus a test set are cheaper and easier to inspect than fine-tuning. Temperature ≤ 0.3 and `max_tokens` ≤ 400 keep answers short and repeatable.

**What breaks?** gpt-4o-mini copies quoted phrases from the prompt: it still opens A02 with the bolded "**no recorded experience**" and then names the `not_yet` entry, contradicting itself in one answer. A07 (languages "at work") came back partial on the live run, mixing project languages into the work answer. The prompt has been tuned against the same 18 questions four times, so the 18-case score flatters it. The held-out score (6 untuned questions: 5 pass, 1 partial) is the honest number.

**What did I learn?** **Agent error I corrected:** after run 1, the agent's prompt fix (rule 1: "match by meaning", with iOS and RAG as examples) was presented as the fix for A02 and A10. Run 2 showed it didn't work, and it introduced a new slip (A07 "JavaScript"). Writing a better instruction wasn't the fix; changing what the model sees (the label index) was. Also, adding a fix aimed at a named failure spends the test set, which is why the held-out cases exist.

## 4. Chat service (`api/`, Java 21, Spring Boot)

**What is this?** `POST /api/chat` validates the question (1–500 chars), builds the prompt, runs the tool loop through OpenRouter, and returns `{ok, answer, model, usage, trace, check}`. `GET /api/profile` serves the profile. Every error is `{"ok": false, "error": "…"}`. As of December 12, a filter limits `/api/chat` to 10 questions a minute per visitor and 60 site-wide, answering 429 before any model call.

**Why this choice?** Java and Spring Boot are what I've shipped (FHIR Lite, Cloud-Native). Bean Validation stops bad input before a billed call. The key is read only from the environment.

**What breaks?** The per-visitor limit trusts the first `X-Forwarded-For` address. Through Vercel that's the real visitor (checked live: my requests were counted as mine whether they came through Vercel or straight to Render), but someone calling the Render URL directly can forge it. The site-wide cap (60 × about $0.0007 a minute) and the $5 key limit bound that. Counts are in memory, so a restart resets them. An upstream failure gives a 502: in run 4, two of 18 calls got a 502 from the provider and passed on retry.

**What did I learn?** **Agent error I corrected:** in the first container smoke test, the agent reported that the rate limit didn't trigger (three questions with a limit of 2 all got 200). The cause was a leftover container from the previous check still holding port 8081 with the default limit of 10, not the filter. A free re-test with empty questions gave 400, 400, 429, 429. A smoke test is only evidence if you know which process answered it.

## 5. Tool: `recent_commits`, the loop and the claim check (`api/.../tools/`)

**What is this?** One tool that reads the latest commits of one of my four profile repositories from GitHub's public API. The loop sends tool results back with their `tool_call_id`, caps the steps, and returns errors (bad arguments, unknown tool) to the model instead of crashing. The claim check flags answers that describe commits for a repository whose tool call failed.

**Why this choice?** Commits are the one thing about me that changes faster than the profile. An `enum` of my four repos keeps the model from browsing anything else.

**What breaks?** The model has no sense of time: asked about "yesterday", gpt-4o-mini said "Yesterday, Patrick committed … on October 22, 2025," and live it called March 2026 commits "recent" in November. The claim check passes both, because every fact is in the tool result. It can't tell "Patrick committed X" from "a teammate committed X" either. Private repos (A17, the internship) are out of reach by design.

**What did I learn?** A check that verifies facts against the tool result can't catch a wrong frame around correct facts. minimax-m3 handled the "yesterday" premise correctly where gpt-4o-mini didn't, so the cheaper model's failure was real and recorded, not fixed by switching models. **[Patrick: one agent error from Week 8 you remember, if any.]**

## 6. Web app (`web/`, React + Vite)

**What is this?** A minimalist phone home screen: `messages` (the chatbot, as text bubbles), `projects`, `notes` (learning and not yet), `contacts` (experience, skills, links, résumé), `settings` (theme and how it works), plus a search line that asks the chatbot. Hash navigation, plain CSS with custom properties, light and dark themes.

**Why this choice?** I wanted it to look like a dumb-phone launcher, which is mostly text, so a CSS framework would fight it. Hash navigation gives a working back button and linkable screens without a router library. Bot answers go through `linkify`, which builds `<a>` elements for http(s) links only and never uses `innerHTML`.

**What breaks?** Render's free tier sleeps; the first question after idle takes 30–60 s, covered by a "waking up…" message after 5 s. Voice memos is in the drawer but shows "not available on this site yet" live. Screenshots taken mid-transition look washed out (the slide/zoom animation), which confused two checks.

**What did I learn?** **Something that looked broken but wasn't the page:** "the voice chat isn't working" turned out to be the voice server not running and its Python dependency not installed. The page had been showing a generic error that hid that. The fix was a clear message for each failure (404: not on this site; server down: "the voice server isn't answering"), so the page says which thing is broken. **[Patrick: your own lesson about the design, e.g. what the phone frame cost or gave you.]**

## 7. Spoken interface (`voice/`, Week 7)

**What is this?** Record a question in the browser, transcribe it, send the transcript to the same `/api/chat`, and speak the answer. A checker scores transcripts by word error rate plus a `must_contain` list (my name, "415", project names).

**Why this choice?** Whisper over Scribe: on my own voice, Whisper got "Manswell" on all three takes; Scribe heard "Vans will" once at 18× the price. MAI Harper over ElevenLabs: both said my name right, and ElevenLabs cost 2.7× as much and took 2.4× as long.

**What breaks?** Whisper turns trailing noise into words ("Music", "Thank you."). WER alone can't tell a misheard name from an extra word, which is why `must_contain` exists. Voice isn't hosted on the live site: a second Render service doubles setup and cold starts for the costliest call per question, and the rubric grades the typed chatbot.

**What did I learn?** My own clip failed at WER 1.0 because I'd recorded the wrong question into the file, and the checker caught it. I re-recorded rather than edit `expected.json`, so the expected text stayed written before the model heard it. The same clip cost 4× more through the page than the command line, still unexplained.

## 8. Adversarial test set (`tests/adversarial/`)

**What is this?** 18 cases across 14 categories (the five required plus learning-vs-shipped, team-credit inflation, prompt injection, contact fabrication and others), a Node runner with no packages, and dated results files that are never edited after a run. Six held-out cases (`heldout.json`) were written after run 3 and never used to change anything.

**Why this choice?** It runs over HTTP, so it tests the deployed path, not a mock (checked December 13 against the live URL: 14 pass, 2 partial, 2 weak, 0 fabrications, draft grades). Comparing gpt-4o-mini with Claude Sonnet showed the cheap model's failures were mislabeling, not inventing: Sonnet had 0 failures in all three runs at about 25× the cost.

**What breaks?** The auto flags (`must_not_contain`) were wrong 11 times out of 11 across six runs: the model says the forbidden phrase inside its own denial ("The premise that Patrick is an expert in machine learning isn't supported"). Every row still needs a person to read it. Run-to-run variation is real: A07 passed in run 4 and came back partial live with no change in between.

**What did I learn?** **Agent error I corrected:** the agent's runner test used a field named `toolName`, but the Java trace field is `tool`; caught before the red commit. Bigger lesson: after four rounds of fixes aimed at named failures, the 18-case score measures how well I tuned, not how the chatbot handles a new question. That's why the held-out number is the one to quote. **[Patrick: your grading. These draft grades become yours only after you've read every row.]**

## 9. Deployment (Render + Vercel)

**What is this?** The Java service runs as a Docker container on Render's free tier (`api/Dockerfile`, `render.yaml`); the React build is on Vercel, and `web/vercel.json` rewrites `/api/*` to Render. The site has its own OpenRouter key with a $5 limit, stored only in Render.

**Why this choice?** Vercel can't run Java, so the API needed a container host. Render is free and builds from the repo; the visitor only ever sees the Vercel URL, so the browser never talks to Render or OpenRouter. All four hosting checks passed on December 13 (`DEPLOY.md`).

**What breaks?** Cold starts. The rate limit is in memory on one instance. Render deploys `main` on every push, so an untested push goes live. Render's Blueprint Retry still couldn't find `render.yaml` after it was merged to `main`, even though GitHub showed it at the root. **[Patrick: say what finally worked.]**

**What did I learn?** **Agent error I corrected:** the first container smoke test returned connection resets (`000`) because the check didn't wait for the app to finish starting; it looked like a broken image. With a readiness wait it passed. Also: the first "Where is Patrick interning?" in the container said "not in the profile" because `main` didn't have PR #1 yet. Merge order matters when the host deploys a branch. **[Patrick: the one thing you'd do differently, for the Dec 14 walkthrough.]**
