# WorkRadar screens

The pictures are in `docs/design/`. This file says how each screen behaves.

## Look

| What | Value |
| --- | --- |
| Page background | `#F4F6FB` |
| Cards | white, 1 px border `#DEE4F0`, corners 18 px |
| Text | `#161A33`, quieter text `#4B5172` |
| Main colour (main buttons, active menu item, chosen date) | `#2C4BD8` |
| Table header row | `#FAFBFE` |
| Field border | `#CBD4E6`, corners 12 px, height 46 px |
| Page width | up to 1440 px, 56 px side padding on a computer, 20 px on a phone |
| Headings | Bricolage Grotesque 700, from `next/font/google`. Page title 38 px, card title 24 px |
| Everything else | Hanken Grotesk, from `next/font/google`. Body 16 px, small 14 px |

**Labels ("How soon?")**

| Label | Background | Text | Meaning shown to the user |
| --- | --- | --- | --- |
| Immediate | `#C5301A` | `#FFFFFF` | Work or a client is stopped now |
| Urgent | `#FFBE3D` | `#161A33` | Due today or tomorrow |
| Important | `#D5DFFF` | `#1B35A8` | Has time, but a date depends on it |
| Can wait | `#E5E7EF` | `#474D66` | No date depends on it |

**Statuses**

| Status | Background | Text |
| --- | --- | --- |
| Not started | `#F1F3F9` | `#4B5172` |
| In progress | `#E9EDF7` | `#161A33` |
| Stuck, Need help, Waiting on client | `#FFE1DB` | `#8F1D0C` |
| Ready to check | `#E0E7FF` | `#1B35A8` |
| Done | `#DDF3E7` | `#0E5A3F` |

**Progress squares:** done `#1F7A55` with a white tick, missed `#E0681F` with a white cross, still planned `#C9D2E8` with a `#7F89AB` edge and no mark.

**Types:** Bug, Client request, Change request, Approval, Follow-up, Routine. **Releases:** None, v2.1, v2.2.

## Rules used everywhere

1. **Sorting:** by label (Immediate, Urgent, Important, Can wait), then by due date.
2. **Open** means not Done and not snoozed.
3. **Stuck** means the status is Stuck, Need help or Waiting on client.
4. **The latest status update wins,** whether it came from a tool or a person. Small text under the status says where it came from: "from Jira", "set by you", "set by Sara", "flagged by Ravi", or "no update yet".
5. **Changes stay in WorkRadar.** Nothing is sent to Slack, Jira, GitHub or email. "Open in Slack" and similar links show a small message: "This demo isn't connected to Slack."
6. **Plan check** is a plain count, with support shown separately: "9 tasks this week + 2 urgent support". It counts the owner's tasks for 14 to 18 December, done ones included. Show it under each name in the owner list.
7. **Snooze** hides a task until tomorrow. It leaves the normal lists and appears in a "Snoozed" group at the end of the priority feed, with a "Bring back" button.
8. **Undo:** after Mark done, Snooze, Not yet, Add or Remove, the row stays in place, says what happened and offers Undo until the user leaves the screen.
9. **Every change adds a line** to "What happened today" and to the task's history, with the time "Just now".
10. **The dates** are fixed. Today is Tuesday 15 December 2026.
11. **Comments are one shared part,** the same on every screen that shows them: the priority feed and task details now, Today and My tasks later. In the priority feed, each row has a "Comments" button with the number of comments. It opens the conversation under that row, with a box to add one. Everywhere, comments show newest first, and the "Add a comment" box sits above the list, so a new comment appears right below it.
12. **A comment after Mark done, Snooze or Not yet:** beside Undo, an optional "Add a comment" button opens the same conversation. A comment is never required. Undo brings the task back but keeps the comment.
13. **Deleting a comment:** people can delete only their own comments, so Neha can't delete Ravi's. After deleting, the comment's place says "Comment deleted" with Undo. Undo puts the comment back in its correct place. The task's history gets a line such as "Neha deleted a comment", without the deleted words.

## Shared parts

- **Menu (manager):** Today, New (with the number left to sort), Priority feed, Plan, Close the day, Progress, then a search icon, and "Neha, manager" with Switch.
- **Menu (member):** My tasks, Team plan, then "Ravi, member" with Switch.
- **Owner, label, type, status, release:** a button that opens a short list. Never a plain browser dropdown.
- **Due date:** a button that opens a calendar, with shortcuts Today, Tomorrow, This Friday, Next Monday. Under each day, small text shows how many tasks the owner has that day, or "free". Days before today can't be picked.
- **Footer on every screen:** "Demo with sample data. Today is set to 15 December 2026." Then three small links: Reset the data, Show an empty screen, Show an error.

## Screens

### 1. Today, `/` (01-today.png)

- Five day cards, Monday to Friday, with one small bar per task: green done, red stuck, grey open.
- **Summary:** 3 short bullets and a "View full summary" button.
- **Needs your attention:** unsorted new tasks labelled Immediate ("Choose an owner"), open Immediate tasks ("Open the task"), and tasks where a message suggests they're done (`maybeDone`, with "Mark done" and "Not yet").
- **Who is stuck:** member, what they're waiting for, and since when.
- **Top work today:** tasks due today, grouped by member.
- **What happened today:** a table with time, who, what happened, from, and status. Newest first.

### 2. Summary, `/summary` (02-summary.png)

- **What is stuck:** one row per problem, not per task. Group stuck tasks by the problem at the start of the chain, using `blockedByTaskId`. The problem holding up the most people comes first. Show or hide the chain of who waits for whom.
- Today by member, new tasks to sort by label, and coming up this week.
- "Write it again" asks the AI for a new summary.

### 3. New tasks, `/new` (03-new-tasks.png)

- One row per new task: title, a Request or Promise tag, the original message and where it came from.
- Owner, due date, label and type are already filled in and can be changed in the row.
- "Add" moves it to the plan. "X" removes it as not a task. "Add all" adds everything left. Both can be undone.
- "Add a task" opens a small form with the same fields and a title. This screen and Plan share the same form; the Priority feed doesn't have it.

### 4. Task details, `/task/[id]` (04-task-details.png)

- Title, where it came from, and the buttons Open in (tool), Snooze, Mark done.
- Owner, due date, label, status, type and release, all changeable.
- The original message, comments with a box to add one, and history.
- When the task is stuck, a red card says who is waiting for what, and which tasks wait for this one.
- If the due date moves and another task waits for this one, say so: `Aman's task "Test the checkout flow" waits for this one, so it may need a new date too.`
- An unknown task shows "We can't find this task" with a link to the feed.
- The back link returns to the screen the task was opened from, such as "Back to plan" or "Back to Today", and the menu highlights that screen. With no previous screen, for example after a reload, it says "Back to priority feed".

### 5. Priority feed, `/feed` (05-priority-feed.png)

- Open tasks in four groups, one per label, each with its meaning and how many are open.
- Filter by tool: All tools, Slack, Jira, GitHub, Email.
- Change the owner and due date in the row. Mark done and Snooze in the row.

### 6. Plan, `/plan` (06-plan.png)

- A grid with one row per member and one column per day, Monday to Friday, with the plan check under each name.
- Week is the default. Sprint shows 14 to 25 December. Month shows December with one column per week and a count in each cell.
- Every task on those days shows, done ones included. Clicking a task opens its details.
- "Add a task" opens the same form as on New tasks.

### 7. Close the day, `/close` (07-close-the-day.png)

- **Not done:** every task due today that isn't done or snoozed, with a reason and a new date.
- Reasons: Waiting on someone outside, Waiting for another task, Not tested yet, Too much work, Plan changed.
- Fill the reason from the status: stuck with another task blocking it, "Waiting for another task"; other stuck tasks, "Waiting on someone outside"; Ready to check, "Not tested yet"; anything else, "Too much work". The new date starts as tomorrow.
- The line under the heading says: "Reasons are filled in from each task's status. Change any that are wrong." The picture says AI did this, but it is a simple rule, so don't call it AI.
- When one unfinished task holds up others in the list, a line under the table says so: `2 of these 3 tasks are late because of "Payment page shows an error".`
- **Done:** tasks finished today.
- "Save and close" saves each missed task with its reason and its first due date, and moves the due date to the new date. Each missed task gets a line in its history and in "What happened today".
- **After "Save and close"** the screen stays open and shows the result: how many were done, how many were missed, and "Why tasks were missed", with each reason and how many tasks it covers. Below that, the missed tasks with owner, reason, first due date and new date, then the Done list.
- A day can be closed once. After that the screen shows the result and says the day is closed, with a "See progress" button. "Reset the data" opens the day again.

### 8. Progress, `/progress` (08-progress.png)

- One square per task, by member and day: done (a tick), missed (a cross) or still planned (empty). A missed task stays on the day it was first due, even after Close the day moves it. Clicking a square opens the task.
- Missed means the task was saved as missed at Close the day. Before the day is closed, today's unfinished tasks are still planned.
- "In numbers": a table with the same numbers per member (done, missed, planned, total) and a Team row.
- "Why tasks were missed": each missed task with its owner and the reason saved at Close the day.
- Today, Week and Month. Week is the default. Month has one column per week of December, like Plan.
- Only in the manager's view, because it shows everyone's missed tasks.

### 9. Member view, `/my-tasks` (09-member-view.png)

- Ravi's open tasks, soonest first: task, due, label, status and comments.
- He can change the status and add comments. He can't change the label, due date or owner.
- Stuck and Waiting on client ask "What or who are you waiting for?". Need help asks "What do you need help with?". The answer shows on Neha's Today screen.
- **Team plan:** other people's open tasks as title, due date and release only. No owner names, no missed tasks and no comments.

### 10. Search, `/search` (10-search.png)

- Searches task titles, messages, comments and owner names as the user types. Found words are highlighted.
- Filters: Everything, Tasks, Comments, each with a number.
- Nothing found: "Nothing found for (word)" and a suggestion to try a person's name or a shorter word.

### 11. Empty and error states (11-empty-state.png, 12-error-state.png)

- **No new tasks:** shown when everything is sorted, or from the footer link.
- **Slack isn't connected** and **The summary didn't load:** two banners on Today, from the footer link. "Try again" removes them. Tasks keep working.

## The AI summary

- The app counts. The AI only writes. `lib/rules.ts` works out the facts, such as done, stuck, why, and new tasks, and sends only those facts to the AI.
- The call happens on the server in `app/api/summary/route.ts`, using Groq, with the key in `GROQ_API_KEY` and the model in `GROQ_MODEL`. Both live only in `.env.local`.
- Ask for exactly 3 short sentences in plain English, using only the facts given.
- Save the result in the browser. Don't call the AI again on every page load, only the first time and on "Write it again".
- **Out of date:** save the facts with an AI summary. If the facts worked out from today's tasks and new tasks no longer match, show a small note beside the summary on Today and Summary: "Tasks have changed since this was written." with a "Write it again" button. A change the facts don't cover, such as a new comment, doesn't count. Never call the AI by itself when tasks change.
- **Reset the data** also clears the saved summary, so a fresh one is written for the fresh data.
- Give up after 10 seconds. If there is no key, no answer or a wrong answer, show the summary written by `lib/rules.ts` and label it "Basic summary. AI isn't available right now."
- Label a real one "Written by AI". Never label a basic one that way.
- Limit the request size, and never send the key or its error message to the browser.

## Numbers to expect with fresh data

Use these to check the work. Don't type them into the screens.

| Check | Expected |
| --- | --- |
| All tasks this week | 32: Mon 5, Tue 8, Wed 8, Thu 6, Fri 5 |
| Open tasks | 23: Immediate 1, Urgent 7, Important 11, Can wait 4 |
| Open tasks by tool | Jira 10, Email 5, Slack 4, GitHub 4 |
| Today | 4 of 8 done |
| Stuck | 3 tasks, 2 problems |
| New tasks to sort | 5: 3 requests and 2 promises |
| Plan check | Ravi 9 + 2 support, Meera 5, Aman 5, Sara 3 + 1 support, Kabir 4, Isha 3 |
| Ravi's open tasks | 8 |
| Search "payment" | 2 tasks and 2 comments |
| Close the day, fresh data | 4 done, 4 not done |
| After marking the price list done and closing the day | 5 done, 3 missed: Waiting on someone outside 1, Waiting for another task 1, Not tested yet 1 |
| Progress, Week, fresh data | 9 done, 0 missed, 23 still planned |
| Progress, Week, after the close above | 10 done, 3 missed, 19 still planned. Ravi 3/1/7/11, Meera 1/0/4/5, Aman 1/1/3/5, Sara 2/0/2/4, Kabir 1/1/2/4, Isha 2/0/1/3 (done/missed/planned/total) |
