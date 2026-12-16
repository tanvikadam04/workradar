---
name: check-step
description: Checks a finished WorkRadar build step against the design and expected numbers, then writes the prompt log entry. Use when Tanvi types /check-step or asks to check the step that was just built.
---

# Check a build step

1. Work out which step was just built from this conversation. If it isn't clear, ask.
2. Run `npm run lint` and `npm run build`. Fix every error.
3. Read the matching section of `docs/SCREENS.md` and open the matching picture in `docs/design/`. List anything missing or different.
4. Work out the numbers in "Numbers to expect with fresh data" that this step affects, using the functions in `lib/rules.ts`. Compare them with the table.
5. Check that no secret key is in the code or staged in git, and that `.env.local` is ignored by git.
6. Fix what is clearly wrong. For anything that is a choice, ask Tanvi.
7. Add an entry to `docs/PROMPT_LOG.md`. Fill in the prompt, what was built and what was wrong. Leave "What I changed or decided" for Tanvi. Never invent it.
8. Reply with: what passed, what you fixed, what you couldn't check, and up to 5 things for Tanvi to click, each with what she should see.

Never say something works unless you ran it.
