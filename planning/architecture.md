# Architecture

## Bounded contexts

| Context | Folder | Owns |
|---------|--------|------|
| Talent | `src/domain/talent` | Consultant model, mock data, session profile store |
| Availability | `src/domain/availability` | Booking and absence rules, free share, timelines |
| People | `src/domain/people` | Search, filters, people list and people timeline |
| Profile | `src/domain/profile` | Profile page and editing |
| Assistant | `src/domain/assistant` | Chat: interpreting questions, rule-based and AI answers |

`talent` and `availability` are the shared kernel the other contexts build on. `src/shared` holds code without domain
knowledge.

## Runtime

- Static single-page app on Vercel (hash routes, so no rewrites).
- `api/chat.ts` (Vercel function) and the Vite dev plugin both use `server/openRouter.ts`. The request and answer are
  defined once in `src/domain/assistant/chatContract.ts` and validated with Zod on both sides.
- No database: profiles come from `mock.ts`, and edits live in `sessionStorage`.
