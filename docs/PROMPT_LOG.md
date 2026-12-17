# Prompt log

This becomes the AI Workflow PDF. Add one entry per build step.

## Design stage, done in Claude

- **AI tool:** Claude, for the PRD, screens and build plan.
- **What I changed:** I dropped the radar idea. I asked for more labels, not fewer. I made the plan check a plain count. I replaced the due date dropdown with a calendar, made the colours the same on all screens, and replaced "How's it going?" with simple statuses and comments.

## Step entries

Copy this for each step:

### Step __: ______

- **Prompt:**
- **What AI built:**
- **What was wrong or missing:**
- **What I changed or decided:**
- **Commit:**

### Step 1: Foundation

- **Prompt:** "Build step 1 only: the foundation. Read docs/SCREENS.md and look at docs/design/01-today.png first. Make the shared store, lib/rules.ts, the colours and fonts, the manager and member menus with Switch, and the footer. Make one page for every screen with only its title. Replace the default Next.js page. Show me your plan in plain words before you write code."
- **What AI built:** A plan first, then: `lib/rules.ts` (TODAY fixed to 15 December 2026, the week, labels, statuses, types, releases, tools, and the rules for open, stuck, snoozed, sorting and the New count); `lib/store.tsx` (one shared store from `data/*.json`, saved in localStorage and loaded only after the page opens); the colours and the Bricolage Grotesque and Hanken Grotesk fonts; Neha's and Ravi's menus with Switch; the footer with Reset the data, Show an empty screen and Show an error; and a title-only page for each of the 10 screens. The unused Next.js starter pictures were deleted.
- **What was wrong or missing:** Nothing failed in lint or build. Numbers worked out with `lib/rules.ts` all match SCREENS.md (32 tasks this week, 23 open, 4 of 8 done today, 3 stuck, 5 new tasks, 8 open for Ravi). Choices AI made on its own: "Team plan" in Ravi's menu jumps to a heading on My tasks instead of its own page; the empty and error footer links only remember the setting until later steps use it. When Ravi was the last person used, Neha's menu shows for a moment on reload before Ravi's appears.
- **What I changed or decided:**
- **Commit:**
