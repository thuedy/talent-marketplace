# Talent Marketplace prototype

A clickable prototype of the people side of the staffing platform: consultant profiles, skills,
development goals and availability. Mock data only: there is no backend and no login.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build the static site into dist/
```

## Deploy to Vercel

Import the repo in Vercel. It detects Vite automatically (build: `npm run build`, output: `dist`).
The app uses hash routes (`/#/people/...`), so no rewrite rules are needed.

## Demo journeys

1. **Staffing manager:** People → Practice "Design", Seniority "Senior", Free at least "50%",
   From "15 Jan" (or about 5 weeks from today) → open Maija Korhonen → check the availability timeline.
2. **Consultant:** My profile (signed in as Aino Laine) → Edit profile → add a skill, change goals → Save.
   Changes last for the browser session; "Reset demo data" in the top bar undoes them.

## Where things are

- `src/data/mock.ts`: consultants, projects, assignments and absences. All dates are relative to today.
- `src/lib/availability.ts`: availability rules (tentative counts as booked; short absences don't break a free period).
- `src/lib/filters.ts`: search, filters and sorting (kept in the URL).
- `src/components/AvailabilityTimeline.tsx`: the 6-month timeline.
- `src/store/ProfileStore.tsx`: session-only profile edits.
