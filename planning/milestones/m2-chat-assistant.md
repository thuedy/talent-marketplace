> Status: COMPLETE
> Index: [../PLAN.md](../PLAN.md)

# M2: Chat assistant for finding people

A staffing manager can ask in plain language who fits and is free, and follow up.

## TM-E4: Rule-based answers

- [x] Interpret questions into search criteria, answer, and explain how each question was read
- [x] Advice: risks, looser searches, team proposals, "Who would you pick?", "Challenge me"

## TM-E5: AI answers

- [x] Local dev helper calls OpenRouter with a key kept on the server, logging to `llm.log`
- [x] Vercel function `api/chat` with the key in project settings; falls back to the rules on any failure
