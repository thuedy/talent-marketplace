# Notes

## Assumptions

- Mock data stands in for the real staffing data until the groups agree on a shared source.

## Risks

- Anyone who can open the deployed site can spend the OpenRouter credit; Vercel Deployment Protection limits this.
- The AI endpoints only check that a request claims to come from the site itself, which scripts can fake, and have no
  rate limit. `/api/project-import` accepts up to about 4 MB per request. Response until decided: Deployment
  Protection on, plus a monthly spending cap on the OpenRouter key.

## Open questions

- Which group's app becomes the shell when the four apps merge (TM-E8)?
