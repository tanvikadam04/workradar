# WorkRadar PRD

Tanvi Kadam, 15 December 2026

**WorkRadar runs the manager's day: it catches work from every tool, helps plan it, and closes each day with what was done, what was missed and why.**

## 1. Problem statement

A team's work arrives in Slack, Jira, GitHub and email. Managers collect it by hand, so requests and promises made in messages get lost, and nobody has a clear record of what was missed or why.

- **Seen first-hand (one team):** emailed requests get missed, ownership is unclear, and nobody records daily who is stuck.
- **Published, background only:** [Atlassian](https://www.atlassian.com/blog/state-of-teams-2025) found teams and leaders spend 25% of their time searching for answers. In [Microsoft's survey](https://microsoft.com/en-us/worklab/work-trend-index/breaking-down-infinite-workday), 52% of leaders (mid-to-senior roles) called work chaotic and fragmented. Both companies sell workplace tools.
- **Gap:** [Jira](https://www.atlassian.com/blog/jira/jira-for-slack-app) turns a Slack thread into a task when someone tags it. [Steady](https://runsteady.com/daily-digest/) sends a daily digest that highlights blockers. Neither page describes catching promises nobody tagged, or recording why work was missed.
- **Not yet proven:** I couldn't interview managers in this timeframe, so the order of pain points is my hypothesis.

## 2. Target users

- **Main:** anyone who manages 5–10 people whose work is spread across two or more tools, in any function.
- **Also:** their team members, who see their own tasks and can flag when they're stuck.
- **Not for now:** executives who need portfolio reports, and one-tool teams.

## 3. User personas (illustrative)

| | Neha, project lead (primary) | Ravi, team member (secondary) |
| --- | --- | --- |
| Goal | Know what's planned, done and stuck without chasing | Know what's next and get help quickly |
| Frustration | Learns of a missed promise when the client calls | Gets asked for the same status in three tools |

## 4. User journey

| Neha's day | Today | With WorkRadar |
| --- | --- | --- |
| Morning | Collects tasks from four tools | Sorts tasks AI has already caught and filled in |
| Planning | Guesses who is free | Sees each person's tasks this week, plus urgent support |
| During the day | Chases people for status | Sees who is Stuck, needs help or is waiting on a client |
| Evening | Asks what got done | Closes the day: done, missed and why |

## 5. Key pain points (in order, my hypothesis)

| Pain point | Result | What answers it |
| --- | --- | --- |
| 1. Promises in chat and email get lost | The client notices first | Promise catcher |
| 2. Work is spread across four tools | Time lost collecting it | New tasks, in one list |
| 3. Stuck work surfaces late | Dates slip | Member flags |
| 4. Nobody sees who has how much | Some people are overloaded | Plan check |
| 5. Nobody records why work was missed | The same problem repeats | Close the day |

## 6. Success metrics

**Prototype test, this week:** at least 4 of 5 testers plan a caught promise and close the day in 3 minutes, without help.

**Proposed 4-week pilot, 10 managers** (gives a direction, not statistical proof):

| Metric | Measured weekly | Target | Decision it informs |
| --- | --- | --- | --- |
| **North Star:** closed days | Working days where every due task is done, or missed with a reason ÷ all working days | 70% by week 4 | Below 50%: make closing shorter |
| **Input:** AI suggestions kept | Suggested tasks added to the plan ÷ all suggested | 60% | Below: suggest fewer, surer tasks |
| **Outcome:** on-time tasks | Tasks done by their first due date ÷ tasks due | +10 points on week 1 | No gain: rethink plan check |
| **Guardrail:** missed promises | Promises AI missed ÷ promises in 100 checked messages | Under 10% | Above: don't rely on it alone |
| **Guardrail:** wrong "done" | Tasks reopened ÷ tasks marked done automatically | Under 2% | Above: always ask first |

## 7. MVP scope

- **In:** a web app with 32 mock tasks, a team of 6, and a manager/member switch. The AI summary is live; caught tasks and promises are sample data.
- **Out:** live connections, login, notifications, sprint capacity planning, and ranking people.

**Priority** is one label, "How soon?". **Immediate:** work or a client is stopped now. **Urgent:** due today or tomorrow. **Important:** has time, but a date depends on it. **Can wait:** no date depends on it. The feed sorts by this label, then due date. Other labels show type, status and release.

**AI suggests, people confirm.** AI finds tasks and promises, fills in details and writes the day's summary. A closed Jira ticket is marked done automatically. "Sent" or "fixed" in a message makes AI ask first. Merged GitHub code shows "Ready to check", not done.

**Status:** the latest update wins, from a tool or a person, and the screen shows which. Changes here don't update Jira in this version.

**Members** update and comment on their own tasks. They see only titles, dates and release in the team plan.

- **Trade-off 1, speed vs trust:** I chose confirming over full automation: slower, but a wrong "done" costs trust. If over 95% of suggestions are kept, I'd automate more.
- **Trade-off 2, openness vs honesty:** members can't see each other's missed tasks, so flagging a problem feels safe.

## 8. Assumptions

| Assumption | If it's wrong | How I'll check |
| --- | --- | --- |
| Members will say when they're stuck | Stuck work stays hidden | App asks after 2 quiet days |
| Managers will spend 5 minutes closing the day | No reasons get recorded | Time 5 testers |
| AI can find promises in messages | Too many wrong tasks | Run it on 100 sample messages |

## 9. Features

| Must-have | Nice-to-have |
| --- | --- |
| Dashboard: AI summary, top work, immediate attention, who is stuck, what happened today | Live connections |
| New tasks with promise catcher; priority feed; search | Notifications |
| Task details: assign, mark done, snooze, labels, comments; plan check under each owner | Sprint capacity |
| Plan by week, sprint or month | Trends in missed work |
| Close the day, with how many were done, how many were missed, and why | Custom labels |
| Progress by today, week or month: done, missed and why | |
| Member view; empty and error states | |

**Decision I'm asking for:** a 4-week pilot with 10 managers, read-only tool access, and a security review.
