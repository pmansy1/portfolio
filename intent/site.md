# Intent: the site

## Goal
The deployed face of the portfolio: a page that looks like a minimalist "dumb phone" home screen inside a phone. A visitor reads a short list of lowercase app names, taps one, and gets that part of the portfolio. The chatbot is the main app. Everything shown comes from `GET /api/profile` (the same file the chatbot answers from) or `POST /api/chat`, so the site can't claim anything the profile doesn't.

## Who it is for
- **Recruiters and collaborators**, who should understand whose site it is and reach the chatbot in one action.
- **Prof. Kousen and the class**, at the December 14 walkthrough: a real question answered, a refusal from the adversarial set, one annotation read aloud.

## Look and feel (decided December 11 with the agent's questions)
- **Home screen:** big lowercase app names, each with a small gray subtitle:
  - `messages` (ask the chatbot)
  - `projects` (shipped work, each with its four-question annotation; renamed from `photos` on Dec 11)
  - `notes` (learning and not yet)
  - `contacts` (about and GitHub)
  - `settings` (theme toggle, how the chatbot works)
- **Search line at the bottom:** typing a question and pressing Enter opens `messages` with it already sent.
- **≡ drawer:** `github` (new tab), `voice memos` (ask by speaking, through the Week 7 voice route), `resume` (a PDF, only if I choose to publish one).
- **Theme:** follows the visitor's system setting. The toggle in `settings` overrides it for the visit.
- **Frame:** on a laptop, a realistic generic phone (rounded body, notch pill, status bar with time, signal, battery), with no brand logos, centered, with my name and headline in large type beside it. On a real phone the screen fills the viewport with no frame.
- **Chat:** text-message bubbles (visitor right, answer left), tappable suggested first questions, and a mic button that records and sends to the voice route.
- **Motion:** apps open with a short zoom or slide, and back returns home. Off when the visitor prefers reduced motion.

## Constraints
- **React + JavaScript with Vite** (spec component 5). Hosted on Vercel; `/api/*` forwarded to the Java service.
- **Accessible:** every app reachable and usable by keyboard; real buttons and links, not divs; visible focus; the chat log in an `aria-live="polite"` region; contrast at least WCAG AA in both themes; the frame is decoration and hidden from screen readers.
- **No key in the browser.** The page calls only `/api/*` on its own origin.
- **Original design.** A generic minimalist launcher. No copied logos, icons, or brand art.
- **Deadline:** the deployed URL with the tag `portfolio-final`, Monday, December 14, 2026, 1:30 PM.

## Not in scope
- Real phone features (lock screen, notifications, gestures beyond swipe-back).
- Editing the profile through the site.
- Storing conversations between visits.

## Success looks like
1. On a laptop, a visitor sees my name and the phone, presses Tab to reach `messages`, and gets an answer from `/api/chat`, all without a mouse.
2. Typing in the search line and pressing Enter shows the question and answer in `messages`.
3. `projects` shows the three projects and their annotations, and `notes` shows learning and not yet, read from `/api/profile`.
4. On a 375 px phone viewport there's no frame and nothing overflows.
5. Switching the theme in `settings` changes both the phone and the page.

**Dec 12:** voice is not hosted on the live site; `voice memos` says it isn't available there. It runs locally (`voice/server.py`).

**Approved by:** Patrick Manswell, December 14, 2026
