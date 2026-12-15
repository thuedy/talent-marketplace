# Talent Marketplace prototype

A clickable prototype of the people side of the staffing platform: consultant profiles, skills,
development goals and availability. Mock data only: there is no backend and no login.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build the static site into dist/
npm test         # unit tests for the chat assistant
```

## Deploy to Vercel

Import the repo in Vercel. It detects Vite automatically (build: `npm run build`, output: `dist`).
The app uses hash routes (`/#/people/...`), so no rewrite rules are needed.

## Demo journeys

1. **Staffing manager:** People → Practice "Design", Seniority "Senior", Free at least "50%",
   From "15 Jan" (or about 5 weeks from today) → open Maija Korhonen → check the availability timeline.
2. **Consultant:** My profile (signed in as Aino Laine) → Edit profile → add a skill, change goals → Save.
   Changes last for the browser session; "Reset demo data" in the top bar undoes them.
3. **Chat:** Ask (bottom right) → "Which senior designers are free in 6 weeks?" → "only in Helsinki" →
   open Maija Korhonen → "Who could replace them?"

## Chat assistant

The chat runs in the browser: it matches words against the profiles and uses the same availability rules
as the rest of the app. There is no language model, API key or network call, so it understands a fixed range of
questions. It says how it read each question and which words it ignored.

It also thinks along: it points out risks (no backup, tentative bookings, old profiles), offers looser versions of a
search, proposes a team for several roles, and answers "Who would you pick?" and "Challenge me". These come from fixed
rules in `advice.ts` and `team.ts`.

## Where things are

- `src/assistant/`: the chat. `interpret.ts` turns a message into a question, `answer.ts` answers it,
  `ChatAssistant.tsx` is the panel.
- `src/data/mock.ts`: consultants, projects, assignments and absences. All dates are relative to today.
- `src/lib/availability.ts`: availability rules (tentative counts as booked; short absences don't break a free period).
- `src/lib/filters.ts`: search, filters and sorting (kept in the URL).
- `src/components/AvailabilityTimeline.tsx`: the 6-month timeline.
- `src/store/ProfileStore.tsx`: session-only profile edits.
