# Architecture

## Bounded contexts

| Context | Folder | Owns |
|---------|--------|------|
| Talent | `src/domain/talent` | Consultant model, mock data, session profile store |
| Availability | `src/domain/availability` | Booking and absence rules, free share, timelines |
| People | `src/domain/people` | Search, filters, people list and people timeline |
| Profile | `src/domain/profile` | Profile page and editing |
| Assistant | `src/domain/assistant` | Chat: interpreting questions, rule-based and AI answers |
| Skill assessment | `src/domain/skill-assessment` | Guided skill check: suggested skills, experience questions, suggested level |

`talent` and `availability` are the shared kernel the other contexts build on. The other allowed dependencies are
one-way: `profile` → `skill-assessment` and `assistant` → `people` (the chat runs people search and links to its list).
`src/shared` holds code without domain knowledge.

## Runtime

- Static single-page app on Vercel (hash routes, so no rewrites).
- AI endpoints (`/api/chat`, `/api/skill-level`, `/api/skill-ideas`, `/api/project-import`) are "AI tasks" in
  `server/tasks/`, listed in `server/aiRoutes.ts`. The Vite dev plugin serves them locally and `api/*.ts` on Vercel;
  both call `server/openRouter.ts`. Each task's request and answer are defined once in the owning domain's
  `*Contract.ts` and validated with Zod on both sides. Every AI feature falls back to rules or explains itself when the
  AI can't answer.
- No database: profiles come from `mock.ts`, and edits live in `sessionStorage`. Stored edits are checked against
  `consultantSchema.ts` when the app loads; edits that no longer fit the model are dropped with a console warning.
