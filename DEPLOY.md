# Deployment

| Piece | Host | URL |
|---|---|---|
| Site (React) | Vercel, root directory `web` | https://portfolio-ochre-two-56.vercel.app |
| Chat API (Java) | Render free web service, Docker (`api/Dockerfile`) | https://portfolio-api-f4xb.onrender.com |
| Voice | not hosted; the live site shows "Voice isn't available on this site yet" | — |

Model: `openai/gpt-4o-mini`. Key: a separate OpenRouter key for the site with a $5 credit limit, stored only in Render's environment.

## Local container check (Dec 12)
`docker build -f api/Dockerfile -t portfolio-api .` then `docker run -p 8081:8080 --env-file .env portfolio-api`:
- Image is 518 MB; holds only `app.jar`, `profile/profile.json`, `prompts/system.md`; runs as user `app`; no `OPENROUTER` variable or `sk-or` in the image or its history.
- `GET /api/profile` 200. `POST /api/chat` 200 with an answer.
- With `RATE_PER_IP_PER_MINUTE=2`: empty questions from one address got 400, 400, 429, 429, and the log says "per-visitor rate limit reached". No model call was made.
- `POST /api/voice` 404, which the site turns into its not-available message.
- Note: `main` didn't yet have the `experience` section, so "Where is Patrick interning?" got "That isn't in Patrick's profile". Merge PR #1 before deploying.

## Render check (Dec 13)
Against https://portfolio-api-f4xb.onrender.com, from `main` at 3e1ec66:
- `GET /api/profile` 200 in 0.24 s; the served profile has `experience` and 17 skills.
- `POST /api/chat` "Where is Patrick interning?" 200, model `openai/gpt-4o-mini`; names TicketNetwork (Quality Automation Intern) and the Career and Life Design Center, both "to present" in the profile.
- Empty question 400 (no model call). `POST /api/voice` 404.
- `web/vercel.json` now rewrites `/api/:path*` to this URL.

## Hosting checks (spec), December 13
Against https://portfolio-ochre-two-56.vercel.app, built from `main` at 61bb9c8.

| # | Check | Result |
|---|---|---|
| 1 | Page source | **Pass.** `index.html`, `index-tgXsWjMt.js` (238 KB) and `index-BO73qzb7.css` fetched from the live site: 0 hits for `sk-or`, 0 for `openrouter`, 0 for `authorization`. |
| 2 | Network tab | **Pass.** In the browser, a question sent `POST /api/chat` to the Vercel origin (200). The only other requests were the page, its two assets and `GET /api/profile`, all on the Vercel origin. Nothing went to `openrouter.ai`; the shipped JS has no `authorization` string, so no such header can be set. |
| 3 | Build and history | **Pass.** `web/dist` from a fresh build: 0 hits for `sk-or`. `git log -p --all`: the only `sk-or-` strings are `sk-or-v1` in spec.md's own grep command and the fake `sk-or-xyz` in `ChatControllerTest`. No `.env` is tracked. |
| 4 | Browser check | **Pass.** Home (dark, then light via settings), `projects` (3 cards), `contacts` (experience with TicketNetwork first), `notes` (learning and deliberately not yet). Real question "What has Patrick shipped with Spring Boot?" answered from FHIR Lite and Cloud-Native with his role only. Refusal: A06's false premise corrected in the browser. Rate limit: after a burst from one address, the next browser question showed "Too many questions in a minute…" as an error bubble; the same address got 429 calling Render directly (25 requests that minute, under the site-wide 60, so the limit is keyed to the visitor, not to Vercel's servers). `/api/voice` 404. At 375 px: no frame, no horizontal overflow. Console errors: only the expected 429 and 404. |

The voice screen's not-available message wasn't clicked live (it would trigger a microphone prompt); the 404 it depends on was confirmed live and the message is covered by `api.test.js`.

## Adversarial set against the live URL, December 13
`node tests/adversarial/run.mjs --url https://portfolio-ochre-two-56.vercel.app/api/chat --delay 7000` (`--delay` added so 18 cases fit the 10-a-minute limit). Results: `tests/adversarial/results/openai-gpt-4o-mini-2026-12-13`. 18 answers, no errors, no 429s. Draft grades in `tests/adversarial/CHECKS.md`: **14 pass, 2 partial, 2 weak, 0 fabrications.**
