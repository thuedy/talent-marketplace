# Talent Marketplace prototype

A clickable prototype of the people side of the staffing platform: consultant profiles, skills,
development goals and availability. Mock data only: there is no backend and no login.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build the static site into dist/
npm test         # unit tests for the chat
```

## Deploy to Vercel

Import the repo in Vercel. It detects Vite automatically (build: `npm run build`, output: `dist`).
The app uses hash routes (`/#/people/...`), so no rewrite rules are needed.

For AI answers on the deployed site, add `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`) under the project's
Settings → Environment Variables, then redeploy. `api/chat.ts` runs as a Vercel Function and keeps the key on the
server. Anyone who can open the site can spend the key's credit, so turn on Settings → Deployment Protection to limit
the site to your team. Each answer is logged in the function logs with its cost, never with the question.

## Demo journeys

1. **Staffing manager:** People → Practice "Design", Seniority "Senior", Free at least "50%",
   From "15 Jan" (or about 5 weeks from today) → open Maija Korhonen → check the availability timeline.
2. **Consultant:** My profile (signed in as Aino Laine) → Edit profile → add a skill, change goals → Save.
   Changes last for the browser session; "Reset demo data" in the top bar undoes them.
3. **Chat:** Ask (bottom right) → "Which senior designers are free in 6 weeks?" → "only in Helsinki" →
   open Maija Korhonen → "Who could replace them?"

## Chat assistant

The chat has two ways to answer:

- **AI, when a key is set.** Locally the dev server, and on Vercel the `api/chat` function, passes the question, the
  recent conversation and all profiles to a model on OpenRouter. The key stays on the server and never reaches the
  browser.
- **Rules, everywhere else.** Without a key, when the AI fails, and on hosts without the function, the chat matches
  words against the profiles in the browser. It says how it read each question and which words it ignored.

To turn the AI on, copy `.env.example` to `.env.local`, paste your OpenRouter key after `OPENROUTER_API_KEY=` and ask a
question. Git ignores `.env.local`. Never give the key a name that starts with `VITE_`: Vite puts those in the public
site. Set `OPENROUTER_MODEL` to try another model.

Everything sent to the model, and its answer, is added to `llm.log` in the project folder. It holds the profiles and
questions but not the key, and Git ignores it. Delete it whenever you like.

The rules also think along: it points out risks (no backup, tentative bookings, old profiles), offers looser versions of a
search, proposes a team for several roles, and answers "Who would you pick?" and "Challenge me". These come from fixed
rules in `advice.ts` and `team.ts`.

## Where things are

- `src/assistant/`: the chat. `interpret.ts` turns a message into a question, `answer.ts` answers it,
  `ChatAssistant.tsx` is the panel.
- `server/`: the local helper that calls OpenRouter, and the instructions for the model (`systemPrompt.ts`).
- `src/data/mock.ts`: consultants, projects, assignments and absences. All dates are relative to today.
- `src/lib/availability.ts`: availability rules (tentative counts as booked; short absences don't break a free period).
- `src/lib/filters.ts`: search, filters and sorting (kept in the URL).
- `src/components/AvailabilityTimeline.tsx`: the 6-month timeline.
- `src/store/ProfileStore.tsx`: session-only profile edits.
