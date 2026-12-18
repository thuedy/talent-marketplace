> Status: IN PROGRESS
> Index: [../PLAN.md](../PLAN.md)

# M3: Harness alignment and merge into the shared staffing tool

All four bootcamp groups work with the same harness and similar code, so their apps can merge into one tool for the
final showcase.

## TM-E6: Team harness in the repo

- [x] Harness in `.claude/`, with hooks that run from the repo
- [x] Code organised by domain (`app/`, `domain/`, `shared/`), one exported component per file
- [x] Zod validation and a `{ success, data | error }` envelope on `/api/chat`
- [x] Unit tests for profile editing, filters, timeline runs and top skills
- [ ] Playwright end-to-end tests for the four demo journeys

## TM-E7: Guided experience for adding skills

Suggest skills, ask a few experience questions per skill and propose a level the consultant can override.

- [x] Prototype: suggestions, four questions per skill, suggested level with reasons, own override
- [x] Unit tests for the level rules and the suggestions
- [x] Recommended skills with a + and a reason on My profile and Edit profile
- [x] Reassess an existing skill's level inline on Edit profile
- [x] Split `GuidedSkillsPage.tsx` into step components
- [x] Move the guided page's state into a tested reducer (`guidedSkillsFlow.ts`), per the harness web rules
- [ ] Test with consultants and tune the questions

## TM-E8: Merge with the other groups

Bring the opportunity marketplace, matching and business metrics apps together into one deployable tool.

## TM-E9: AI help for keeping skills and projects up to date

Consultants describe their work in their own words and AI turns it into profile data they check before saving. Value
hypothesis: profiles stay fuller and more accurate when updating them takes a sentence, not a form.
Out of scope: CV formats other than PDF, text and Markdown; adding projects through the Ask chat.

- [x] AI tasks on the server: one shared OpenRouter call, logging and origin checks for every AI endpoint
- [x] TM-E9-S1: Describe a skill in your own words and AI fills in the four questions (rules still set the level)
- [x] TM-E9-S2: Recommended skills with personal AI reasons, rule-based fallback, cached per profile per session
- [x] TM-E9-S3: Add past projects from a description or an uploaded CV, reviewed and edited before adding
- [ ] Try the three with a real key and tune the instructions in `server/tasks/`
- [ ] Decide whether deployed AI endpoints need a spending cap beyond Deployment Protection
