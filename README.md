# WorkRadar

WorkRadar runs a manager's day. It gathers work from Slack, Jira, GitHub and email into one list, helps the manager sort and plan it, and closes the day with what was done, what was missed and why. Progress shows the same over the week.

**Try it:** [workradar-wheat.vercel.app](https://workradar-wheat.vercel.app)

## A quick tour

1. **New:** add a new task, or sort the ones found in messages.
2. **Plan:** see the new task in the week grid, one row per person and one column per day. Click it to open it and change its owner or due date. Week, Sprint and Month show different spans of time.
3. **Switch** to Ravi, a team member, and set one of his tasks to "Need help".
4. **Switch** back to Neha, the manager. Ravi's answer shows under "Who is stuck" on Today.
5. On Today, **Mark done** "Send price list to the client".
6. **Close the day:** see how many tasks were done, how many were missed, and why.
7. **Progress:** one square per task for each person and day: a tick for done, a cross for missed, empty for still planned. Below it are the same numbers in a table and the reason each task was missed. Switch between Today, Week and Month.

"Reset the data" at the bottom of every screen starts again.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

1. `npm install`
2. `npm run dev`
3. Open [http://localhost:3000](http://localhost:3000).

For the AI summary, add a file named `.env.local` with your own [Groq](https://console.groq.com) key. Without it, the app still works and shows a basic summary.

```
GROQ_API_KEY=your-key-here
GROQ_MODEL=openai/gpt-oss-20b
```

## What is sample data and what is real AI

- **Sample data:** every task, person, message and comment comes from the files in `data/`. Nothing is connected to Slack, Jira, GitHub or email, and nothing is sent to them. "Today" is always Tuesday 15 December 2026, so the sample data always looks right. Your changes are saved only in your own browser.
- **Rules, not AI:** all counts, sorting, "who is stuck" and the reasons on Close the day come from simple rules in `lib/rules.ts`.
- **Real AI:** only the 3-sentence summary on Today and Summary. The app works out the facts and sends just those to a Groq model, which writes them as sentences. It is labelled "Written by AI". If the AI is not available, a basic summary is shown instead and labelled that way.

Built with Next.js, TypeScript and Tailwind CSS as a course assignment.
