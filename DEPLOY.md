# Deployment

| Piece | Host | URL |
|---|---|---|
| Site (React) | Vercel, root directory `web` | _(after step 6)_ |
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

## Hosting checks (spec)
| # | Check | Result |
|---|---|---|
| 1 | Page source: no `sk-or`, no `openrouter.ai` | _pending_ |
| 2 | Network tab: only `/api/chat` on the Vercel origin; no `Authorization` header | _pending_ |
| 3 | Build and history grep | _pending_ |
| 4 | Browser check on the live URL | _pending_ |

Adversarial set against the live URL: _pending_ (`node tests/adversarial/run.mjs --url https://<site>/api/chat`).
