@AGENTS.md

# WorkRadar

A web app that runs a manager's day: it collects work from Slack, Jira, GitHub and email, helps plan it, and closes each day with what was done, what was missed and why. It is a course assignment, so it must be easy to open, try and explain.

Tanvi is a beginner. Explain what you did in plain words, in 5 sentences or fewer. When she must do something herself, give numbered steps.

## Read before you build

- `docs/SCREENS.md`: what each screen does, the rules and the numbers to expect
- `docs/design/*.png`: how each screen looks. Open the picture for the screen you are building
- `docs/PRD.md`: why the product exists. Use it when a choice isn't covered elsewhere

If the picture and `SCREENS.md` disagree, follow `SCREENS.md` and say so.

## Tech rules

- Next.js App Router, TypeScript and Tailwind. No database, no login, no Supabase.
- Sample data lives in `data/*.json`. Never write sample tasks inside a component.
- All changes go through one shared store in `lib/store.tsx`, saved in the browser's `localStorage`. Every screen reads from it, so a change on one screen shows on all of them.
- Load saved data only after the page has opened in the browser, so the server and browser never disagree.
- Put every count, sort and filter in `lib/rules.ts`. Never type a count such as "23" into a screen.
- "Today" is always 15 December 2026, from one constant, `TODAY`, in `lib/rules.ts`. Never use the computer's real date to decide what is due. The sample data would look wrong a day later.
- Don't add a package unless it is needed. Ask first and say why in one sentence.
- Secret keys go only in `.env.local`. Never print one, commit one or use one in browser code.

## Design rules

- Same colours, fonts and spacing on every screen. The values are in `docs/SCREENS.md`.
- Short, plain English on screen. No technical words.
- Everything works with a keyboard and on a 390 px wide phone, with no sideways scrolling of the page.
- Buttons and fields are at least 44 px tall. Never show meaning by colour alone.

## How to work

- Build only the step that was asked for. Don't start the next one.
- Before saying a step is finished, run `npm run lint` and `npm run build` and fix every error.
- If something in the request is unclear or looks wrong, ask before building.
- Commit straight to main and push there. Don't create branches.
- Don't push to GitHub unless asked.
