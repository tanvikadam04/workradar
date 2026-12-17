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
- **What I changed or decided:*I asked for a plan before any code was written. I read it and approved it, including keeping Team plan on the same page as My tasks.*
- **Commit:**

### Step 2: Priority feed

- **Prompt:** "Build step 2 only: the priority feed, using docs/SCREENS.md and docs/design/05-priority-feed.png. Make the owner list, label list, status list and calendar as shared parts, because other screens will use them. Include the tool filter, Mark done, Snooze, Undo and the Snoozed group."
- **What AI built:** The Priority feed at `/feed`: open tasks in four groups (Immediate, Urgent, Important, Can wait), each with its meaning and how many are open; the tool filter (All tools, Slack, Jira, GitHub, Email); owner and due date changed in the row; Mark done and Snooze, with the row staying in place and offering Undo until you leave; a Snoozed group at the end with Bring back; "Open in Slack" and similar showing "This demo isn't connected to Slack." Shared parts in `components/pickers/`: a list picker that opens a short list (not a browser dropdown), the owner list with each person's plan check, the label list, the status list, and the calendar with Today, Tomorrow, This Friday, Next Monday, a task count or "free" under each day, and days before today blocked. New rules in `lib/rules.ts` for dates, plan check, feed groups, open counts and "from Jira / set by you / flagged by Ravi". New store changes in `lib/store.tsx` for Mark done, Snooze, Bring back, owner, due date and Undo, each adding a "Just now" line to the task's history and to "What happened today".
- **What was wrong or missing:** Lint and build passed. Numbers worked out with `lib/rules.ts` match SCREENS.md: 23 open (Immediate 1, Urgent 7, Important 11, Can wait 4), by tool Jira 10, Email 5, Slack 4, GitHub 4, and plan check Ravi 9 + 2 support, Meera 5, Aman 5, Sara 3 + 1 support, Kabir 4, Isha 3. Row order matches the picture. Python wasn't on the computer, so AI made the edits another way. Choices AI made on its own: changing an owner or due date has no Undo (SCREENS.md lists Undo only for Mark done, Snooze, Add and Remove); a snoozed row stays in its group with Undo and moves to the Snoozed group only after leaving the screen; the calendar count under each day includes done tasks, like the plan check. Not checked in a real browser: clicking, keyboard use and the 390 px phone layout.
- **What I changed or decided:** AI counted finished tasks in the calendar. I changed it to open tasks only, because the number should show how busy someone is. I kept no Undo for owner and date changes, because you can just pick the old one again.
- **Commit:**
