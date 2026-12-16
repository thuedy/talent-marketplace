# Talent Marketplace prototype

A clickable prototype of the people side of the staffing platform: consultant profiles, skills,
development goals and availability. Mock data only: there is no backend and no login.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build the static site into dist/
npm test         # unit tests
npm run test:coverage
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
3. **Guided skills (prototype):** My profile → "Add skills" (top right of Skills & experience, or
   "More ideas" under the recommendations) → pick suggested skills (from your projects, growth goals, your practice, related skills)
   → answer four experience questions per skill and see the suggested level → Review → Add to profile.
   "Recommended for you" on My profile and Edit profile says why each skill is suggested; + opens the
   four questions in a popup and adds the skill at the suggested level. On Edit profile, "Reassess"
   next to a skill opens the same popup to update its level. On My profile, hovering a skill shows
   reassess and remove icons that save straight away (remove asks to confirm).
   With AI on: in the skill popup and in each step of the guided page, "Describe it in your own words" fills in the
   four answers; recommendations get personal reasons (marked ✦ AI), on the profile and as the first card of the guided
   page; and "Add projects" under Past projects drafts projects from a description or an
   uploaded CV (PDF, text or Markdown) for you to check before adding. You can also enter projects by hand there,
   with or without AI, and the form opens empty when the AI finds nothing.
4. **Chat:** Ask (bottom right) → "Which senior designers are free in 6 weeks?" → "only in Helsinki" →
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

The same key turns on the AI help for skills and projects (see journey 3). Without it, recommendations use the
built-in rules and the describe and import boxes say the AI isn't set up. Skill recommendations are asked for once per
profile per browser session. Uploaded PDFs go to the model but are only named in `llm.log`; typed text and the text of uploaded text files
are logged in full, like chat questions.

Everything sent to the model, and its answer, is added to `llm.log` in the project folder. It holds the profiles and
questions but not the key, and Git ignores it. Delete it whenever you like.

The rules also think along: it points out risks (no backup, tentative bookings, old profiles), offers looser versions of a
search, proposes a team for several roles, and answers "Who would you pick?" and "Challenge me". These come from fixed
rules in `src/domain/assistant/advice.ts` and `team.ts`.

## Where things are

The code is organised by domain (see [CLAUDE.md](CLAUDE.md) for the full layout):

- `src/app/`: entry point, routes and the app shell.
- `src/domain/assistant/`: the chat. `interpret.ts` turns a message into a question, `answer.ts` answers it,
  `ChatAssistant.tsx` is the panel, `chatContract.ts` defines what `/api/chat` accepts and returns.
- `src/domain/talent/mock.ts`: consultants, projects, assignments and absences. All dates are relative to today.
- `src/domain/availability/availability.ts`: availability rules (tentative counts as booked; short absences don't break
  a free period). `AvailabilityTimeline.tsx` is the 6-month timeline.
- `src/domain/people/filters.ts`: search, filters and sorting (kept in the URL).
- `src/domain/profile/`: the profile page and the edit form (`profileDraft.ts` holds the editing rules).
- `src/domain/skill-assessment/`: the guided skill check. The questions and level rules are in `skillAssessment.ts`,
  the suggestions in `skillSuggestions.ts`.
- `src/domain/talent/ProfileStore.tsx`: session-only profile edits.
- `server/`: the AI endpoints. `aiRoutes.ts` lists them, `tasks/` has each one's instructions for the model, and
  `openRouter.ts` calls OpenRouter. `api/` has one Vercel function per endpoint.
- `planning/PLAN.md`: milestones and epics.

## Claude Code harness

The team's shared Claude Code harness is in `.claude/`, copied from
[futu-marcos-silveira/general-harness](https://github.com/futu-marcos-silveira/general-harness) at commit `80eea6a`.
Claude Code picks it up automatically when you open this repo, so no global install is needed:

- `.claude/CLAUDE.md`: general instructions (planning model, testing, architecture, behaviour).
- `.claude/rules/`: coding rules that load when matching files are touched (common, TypeScript, web, planning, …).
- `.claude/skills/`, `.claude/agents/`, `.claude/commands/`: skills, subagents and slash commands (`/code`, `/commit`, `/update-docs`).
- `.claude/settings.json`: the hooks (block `--no-verify`, protect linter configs, typecheck edited files and warn about
  `console.log` when Claude stops). They run from `.claude/scripts/`.
- `.mcp.json`: the Playwright MCP server used by the `e2e-runner` agent. Claude Code asks before enabling it.

Left out on purpose: the harness owner's personal settings (model, theme, permission mode, turned-off skills) and
`commands-disabled/`. Put personal preferences in `.claude/settings.local.json`, which Git ignores.

If you also have the harness in `~/.claude`, its hooks run twice (once from each settings file). Remove the global copy,
or keep it only if you need it for other projects.

To update: copy the changed folders from the harness repo into `.claude/`, keep the `$CLAUDE_PROJECT_DIR` paths in
`.claude/settings.json` and `.claude/scripts/package.json` (it marks the hook scripts as CommonJS, since this project is
an ES module package), then update the commit above.
