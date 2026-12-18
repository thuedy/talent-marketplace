# Talent Marketplace

The people side of the AI Bootcamp staffing tool: consultant profiles, skills, development goals, availability and a
chat assistant. Mock data only; no backend database and no login.

The team harness lives in `.claude/` (agents, skills, rules, hooks); its general instructions are in
[.claude/CLAUDE.md](.claude/CLAUDE.md). This file only holds what is specific to this project.

## Stack

- React 19 + TypeScript (strict) + Vite, hash routing with React Router
- Vitest for unit tests, colocated in `__tests__/` folders
- Zod for validation at system boundaries (requests and answers of the `/api/*` AI endpoints, the OpenRouter response)
- Vercel: static site plus one function per AI endpoint in `api/`, calling OpenRouter with a server-side key

## Commands

```bash
npm run dev            # http://localhost:5173, includes the local /api/* AI endpoints
npm test               # unit tests
npm run test:coverage  # coverage for logic files (80% is the benchmark, not a gate)
npm run typecheck      # app and server
npm run build          # typecheck, then build dist/
```

## Layout

Organised by domain, as the harness's web rules ask:

- `src/app/`: composition root (entry, router, shell, global CSS)
- `src/domain/talent/`: the consultant model, mock data, the session profile store and small consultant visuals
- `src/domain/availability/`: availability rules and the profile timeline
- `src/domain/people/`: finding people: list page, filters (kept in the URL), cards and the people timeline
- `src/domain/profile/`: viewing and editing a profile
- `src/domain/skill-assessment/`: the guided skill check (suggested skills, experience questions, suggested level)
- `src/domain/assistant/`: the chat (rule-based answers, the AI answer and `chatContract.ts`, the `/api/chat` contract)
- `src/shared/`: no domain knowledge (Card, EmptyState, date helpers, the API response envelope)
- `server/`: the AI endpoints. `aiRoutes.ts` lists them, `tasks/` holds each one's instructions for the model, and
  `openRouter.ts` makes the call, used by the Vite dev plugin and by the `api/*.ts` functions on Vercel
- `planning/`: delivery plan; [planning/PLAN.md](planning/PLAN.md) is the index

## Project rules

- Domains may import from `talent`, `availability` and `shared`. Two more one-way links are allowed: `profile` →
  `skill-assessment` and `assistant` → `people` (the chat runs people search and links to its filtered list). No
  other domain imports `assistant` or `profile`, and `shared` imports from no domain.
- `server/` runs in Node directly, so its imports, and anything it imports from `src/`, use `.ts` extensions.
- Never put the OpenRouter key in a `VITE_` variable: Vite ships those to the browser.
- A new AI endpoint needs a task in `server/tasks/`, an entry in `server/aiRoutes.ts` and a matching `api/<name>.ts`
  (a test checks the last two agree). Its request and answer schemas live in the owning domain's `*Contract.ts`.
- All dates in the mock data are relative to today; tests must not assume a fixed date.
- Profile edits saved in `sessionStorage` are checked against `talent/consultantSchema.ts` on load. When the
  `Consultant` model changes, update the schema and bump `STORAGE_KEY` in `talent/ProfileStore.tsx`.
