// Every fixed value, count, sort and filter in WorkRadar lives here.
// Screens call these functions. They never type a number themselves.

// ---------- Dates ----------

/** "Today" for the whole app. Never use the computer's real date. */
export const TODAY = "2026-12-15";

/** The working week shown on Today and Plan: Monday 14 to Friday 18 December 2026. */
export const WEEK = [
  "2026-12-14",
  "2026-12-15",
  "2026-12-16",
  "2026-12-17",
  "2026-12-18",
] as const;

// ---------- Fixed lists ----------

export const LABELS = ["Immediate", "Urgent", "Important", "Can wait"] as const;
export type Label = (typeof LABELS)[number];

/** What each label means, and its colours (Tailwind classes from app/globals.css). */
export const LABEL_INFO: Record<Label, { meaning: string; className: string }> = {
  Immediate: {
    meaning: "Work or a client is stopped now",
    className: "bg-immediate text-immediate-ink",
  },
  Urgent: {
    meaning: "Due today or tomorrow",
    className: "bg-urgent text-urgent-ink",
  },
  Important: {
    meaning: "Has time, but a date depends on it",
    className: "bg-important text-important-ink",
  },
  "Can wait": {
    meaning: "No date depends on it",
    className: "bg-canwait text-canwait-ink",
  },
};

export const STATUSES = [
  "Not started",
  "In progress",
  "Stuck",
  "Need help",
  "Waiting on client",
  "Ready to check",
  "Done",
] as const;
export type Status = (typeof STATUSES)[number];

/** Colours for each status (Tailwind classes from app/globals.css). */
export const STATUS_CLASS: Record<Status, string> = {
  "Not started": "bg-notstarted text-notstarted-ink",
  "In progress": "bg-inprogress text-inprogress-ink",
  Stuck: "bg-stuck text-stuck-ink",
  "Need help": "bg-stuck text-stuck-ink",
  "Waiting on client": "bg-stuck text-stuck-ink",
  "Ready to check": "bg-readycheck text-readycheck-ink",
  Done: "bg-done text-done-ink",
};

export const TYPES = [
  "Bug",
  "Client request",
  "Change request",
  "Approval",
  "Follow-up",
  "Routine",
] as const;
export type TaskType = (typeof TYPES)[number];

/** Releases. `null` in the data means "None". */
export const RELEASES = ["v2.1", "v2.2"] as const;
export type Release = (typeof RELEASES)[number];

export const TOOLS = ["Slack", "Jira", "GitHub", "Email"] as const;
export type Tool = (typeof TOOLS)[number];

/** Where a task came from: one of the tools, or written in WorkRadar with "Add a task". */
export type Source = Tool | "WorkRadar";

/** The tool a task came from, or `null` for a task written in WorkRadar. */
export function toolOf(task: { source: Source }): Tool | null {
  return task.source === "WorkRadar" ? null : task.source;
}

// ---------- Shapes of the sample data in data/*.json ----------

export type Comment = { by: string; at: string; text: string };
/** Only lines added in the app have an id, so Undo can remove them. */
export type HistoryLine = { id?: string; at: string; text: string };

export type Task = {
  id: string;
  title: string;
  source: Source;
  sourceDetail: string;
  message: string;
  type: TaskType;
  label: Label;
  owner: string;
  due: string;
  /**
   * The date the task was first due, kept when "Close the day" moves a missed task,
   * so a task missed twice still shows the first day it was due. Not in the sample data.
   */
  firstDue?: string;
  release: Release | null;
  status: Status;
  statusFrom: string | null;
  /** "Just now" when someone set the status in WorkRadar. Not in the sample data. */
  statusAt?: string;
  support: boolean;
  snoozedUntil: string | null;
  waitingFor: string | null;
  blockedByTaskId: string | null;
  stuckSince: string | null;
  problem: string | null;
  outsideParty: string | null;
  nextStep: string | null;
  maybeDone: Comment | null;
  comments: Comment[];
  history: HistoryLine[];
};

export type NewTask = {
  id: string;
  title: string;
  kind: "Request" | "Promise";
  source: Tool;
  sourceDetail: string;
  message: string;
  suggested: { owner: string; due: string; label: Label; type: TaskType };
};

export type Person = { name: string; role: "manager" | "member"; color: string };

export type ActivityLine = {
  /** Only lines added in the app have an id, so Undo can remove them. */
  id?: string;
  at: string;
  who: string;
  text: string;
  source: string;
  /** Empty for comments, which don't change a task's status. */
  status: string;
};

// ---------- Rules used everywhere ----------

/** Snoozed means hidden until a day after today. */
export function isSnoozed(task: Task): boolean {
  return task.snoozedUntil !== null && task.snoozedUntil > TODAY;
}

/** Open means not Done and not snoozed. */
export function isOpen(task: Task): boolean {
  return task.status !== "Done" && !isSnoozed(task);
}

/** Stuck means the status is Stuck, Need help or Waiting on client. */
export function isStuck(task: Task): boolean {
  return (
    task.status === "Stuck" ||
    task.status === "Need help" ||
    task.status === "Waiting on client"
  );
}

/** Sort by label (Immediate first), then by due date (soonest first). Returns a new list. */
export function sortTasks<T extends { label: Label; due: string }>(tasks: T[]): T[] {
  return [...tasks].sort(
    (a, b) =>
      LABELS.indexOf(a.label) - LABELS.indexOf(b.label) || a.due.localeCompare(b.due),
  );
}

/** How many new tasks are still waiting to be sorted (the number next to "New" in the menu). */
export function countNewToSort(newTasks: NewTask[]): number {
  return newTasks.length;
}

// ---------- Dates, worked out from TODAY (never the computer's clock) ----------

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Turn "2026-12-15" into a date at midnight UTC, so time zones never shift the day. */
function toDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The date `days` after `iso` (use a negative number to go back). */
export function addDays(iso: string, days: number): string {
  const date = toDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** 0 is Sunday, 1 is Monday … 6 is Saturday. */
export function weekdayOf(iso: string): number {
  return toDate(iso).getUTCDay();
}

/** "Tue 15 Dec" */
export function formatDay(iso: string): string {
  const date = toDate(iso);
  return `${DAY_NAMES[date.getUTCDay()].slice(0, 3)} ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()].slice(0, 3)}`;
}

/** "Tuesday 15 December", for screen readers and calendar labels. */
export function formatLongDay(iso: string): string {
  const date = toDate(iso);
  return `${DAY_NAMES[date.getUTCDay()]} ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]}`;
}

/** "December 2026" for a month given as "2026-12". */
export function formatMonth(month: string): string {
  const date = toDate(`${month}-01`);
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "2026-12" plus or minus a number of months. */
export function addMonths(month: string, months: number): string {
  const date = toDate(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return toIso(date).slice(0, 7);
}

/**
 * The days to draw for a month calendar, Monday first.
 * `null` fills the empty boxes before the 1st and after the last day.
 */
export function calendarDays(month: string): (string | null)[] {
  const first = `${month}-01`;
  const blanksBefore = (weekdayOf(first) + 6) % 7; // Monday = 0 blanks
  const days: (string | null)[] = Array(blanksBefore).fill(null);
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  while (days.length % 7 !== 0) days.push(null);
  return days;
}

/** The day after TODAY. Snoozed tasks come back then. */
export const TOMORROW = addDays(TODAY, 1);

/** The next day after `iso` that falls on the given weekday (never `iso` itself). */
function nextWeekday(iso: string, weekday: number): string {
  const gap = (weekday - weekdayOf(iso) + 7) % 7 || 7;
  return addDays(iso, gap);
}

/** The quick picks shown at the top of every calendar. */
export const DATE_SHORTCUTS: { label: string; date: string }[] = [
  { label: "Today", date: TODAY },
  { label: "Tomorrow", date: TOMORROW },
  {
    label: "This Friday",
    date: weekdayOf(TODAY) === 5 ? TODAY : nextWeekday(TODAY, 5),
  },
  { label: "Next Monday", date: nextWeekday(TODAY, 1) },
];

/** Days before today can't be picked. */
export function isPast(iso: string): boolean {
  return iso < TODAY;
}

// ---------- Owners ----------

/**
 * How many open tasks an owner has due on one day (not done, not snoozed).
 * Shown under each calendar day, so a manager can see how busy someone is.
 */
export function countOpenTasksOn(tasks: Task[], owner: string, day: string): number {
  return tasks.filter((t) => isOpen(t) && t.owner === owner && t.due === day).length;
}

/**
 * Plan check: the owner's tasks for the week, done ones included,
 * with support work counted separately.
 */
export function planCheck(tasks: Task[], owner: string): { tasks: number; support: number } {
  return planCount(tasks, owner, (day) => (WEEK as readonly string[]).includes(day));
}

/** An owner's tasks on the days that pass `onDay`, done ones included, with support counted separately. */
function planCount(
  tasks: Task[],
  owner: string,
  onDay: (day: string) => boolean,
): { tasks: number; support: number } {
  const mine = tasks.filter((t) => t.owner === owner && onDay(t.due));
  return {
    tasks: mine.filter((t) => !t.support).length,
    support: mine.filter((t) => t.support).length,
  };
}

/** "9 tasks this week + 2 urgent support" */
export function planCheckText(check: { tasks: number; support: number }): string {
  const main = `${check.tasks} ${check.tasks === 1 ? "task" : "tasks"} this week`;
  return check.support > 0 ? `${main} + ${check.support} urgent support` : main;
}

// ---------- Where a status came from ----------

/** Small text under a status: "from Jira", "set by you", "flagged by Ravi" or "no update yet". */
export function statusSourceText(task: Task, viewer: string): string {
  const from = task.statusFrom;
  if (!from) return "no update yet";
  if ((TOOLS as readonly string[]).includes(from)) return `from ${from}`;
  if (from === viewer) return "set by you";
  if (isStuck(task)) return `flagged by ${from}`;
  return `set by ${from}`;
}

/** How a tool is named inside a sentence: "Open in Slack", "Open in email". */
export function toolInSentence(tool: Tool): string {
  return tool === "Email" ? "email" : tool;
}

/** "Bug, v2.1" or just "Follow-up" when there is no release. */
export function typeAndRelease(task: Task): string {
  return task.release ? `${task.type}, ${task.release}` : task.type;
}

// ---------- Priority feed ----------

export type ToolFilter = Tool | "All";

function matchesTool(task: Task, tool: ToolFilter): boolean {
  return tool === "All" || task.source === tool;
}

/**
 * Open tasks from one tool (or all tools), sorted, in one group per label.
 * `keepIds` are tasks just marked done or snoozed: they stay in place so Undo can be offered.
 * `open` counts only the tasks that are really open.
 */
export function feedGroups(
  tasks: Task[],
  tool: ToolFilter,
  keepIds: string[] = [],
): { label: Label; tasks: Task[]; open: number }[] {
  const shown = sortTasks(
    tasks.filter((t) => (isOpen(t) || keepIds.includes(t.id)) && matchesTool(t, tool)),
  );
  return LABELS.map((label) => {
    const inGroup = shown.filter((t) => t.label === label);
    return { label, tasks: inGroup, open: inGroup.filter(isOpen).length };
  });
}

/** How many tasks are open, for one tool or all tools. */
export function countOpen(tasks: Task[], tool: ToolFilter = "All"): number {
  return tasks.filter((t) => isOpen(t) && matchesTool(t, tool)).length;
}

/**
 * Snoozed tasks that aren't done, sorted, for the "Snoozed" group at the end of the feed.
 * `skipIds` are tasks still shown in their own group with Undo.
 */
export function snoozedTasks(tasks: Task[], tool: ToolFilter, skipIds: string[] = []): Task[] {
  return sortTasks(
    tasks.filter(
      (t) =>
        isSnoozed(t) && t.status !== "Done" && matchesTool(t, tool) && !skipIds.includes(t.id),
    ),
  );
}

// ---------- Task details ----------

/** The task with this id, or `undefined` if there is none. */
export function findTask(tasks: Task[], id: string): Task | undefined {
  return tasks.find((t) => t.id === id);
}

/** Tasks that aren't done and can't go on until this one is finished. */
export function tasksWaitingOn(tasks: Task[], id: string): Task[] {
  return sortTasks(tasks.filter((t) => t.blockedByTaskId === id && t.status !== "Done"));
}

/** "Stuck since 11:20 am", "Stuck since Mon 14 Dec" or just "Stuck". */
export function stuckSinceText(task: Task): string {
  const word = task.status === "Stuck" ? "Stuck" : task.status;
  if (!task.stuckSince) return word;
  const since = task.stuckSince.replace(/^Today, /, "");
  return `${word} since ${since === "Just now" ? "just now" : since}`;
}

/** Start a phrase like "The client's approval" in lower case, so it reads well mid-sentence. */
function midSentence(text: string): string {
  return text.replace(/^The /, "the ");
}

/** "Ravi is waiting for the payment provider's reply." */
export function waitingText(task: Task): string {
  if (task.status === "Need help") {
    return task.waitingFor
      ? `${task.owner} needs help with ${midSentence(task.waitingFor)}.`
      : `${task.owner} needs help but hasn't said with what yet.`;
  }
  return task.waitingFor
    ? `${task.owner} is waiting for ${midSentence(task.waitingFor)}.`
    : `${task.owner} hasn't said what is holding this up yet.`;
}

/** The small line under the fields: who set the status, and why it's set here. */
export function statusNote(task: Task, viewer: string): string {
  const from = task.statusFrom;
  const fromTool = from !== null && (TOOLS as readonly string[]).includes(from);
  const who = from === viewer ? "You" : from;
  let when = "";
  if (task.statusAt === "Just now") when = " just now";
  else if (task.stuckSince && isStuck(task) && !fromTool) {
    const since = task.stuckSince.replace(/^Today, /, "");
    when = since.includes(":") ? ` at ${since}` : ` on ${since}`;
  }
  const first = from ? `${who} set the status to ${task.status}${when}.` : "No one has set a status yet.";

  const second =
    task.source === "WorkRadar"
      ? "This task was written in WorkRadar, so the latest update here wins."
      : task.source === "Slack" || task.source === "Email"
      ? `${task.source === "Slack" ? "Slack messages have" : "Emails have"} no status, so the owner sets it here.`
      : `The latest update wins, from ${task.source} or from a person here.`;
  return `${first} ${second}`;
}

/** Shown after the due date moves: `Aman's task "Test the checkout flow" waits for this one, …` */
export function dateMoveWarning(waiting: Task): string {
  return `${waiting.owner}'s task "${waiting.title}" waits for this one, so it may need a new date too.`;
}

// ---------- Comments ----------

/** How many comments a task has, for the "Comments" button. */
export function countComments(task: Task): number {
  return task.comments.length;
}

/** People can delete only their own comments. */
export function canDeleteComment(comment: Comment, viewer: string): boolean {
  return comment.by === viewer;
}

/**
 * Comments are saved in the order they were written. Screens show them newest first:
 * this turns a list in saved order around, without changing the saved list.
 */
export function newestFirst<T>(items: T[]): T[] {
  return [...items].reverse();
}

// ---------- Today screen ----------

/** "Tuesday, 15 December", under the Today heading. */
export function formatTodayLine(iso: string): string {
  const date = toDate(iso);
  return `${DAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]}`;
}

/** Done tasks are green, stuck ones red, the rest grey. */
export type BarKind = "done" | "stuck" | "open";

export function barKind(task: Task): BarKind {
  if (task.status === "Done") return "done";
  if (isStuck(task)) return "stuck";
  return "open";
}

const BAR_ORDER: BarKind[] = ["done", "stuck", "open"];

/** "1 task" or "3 tasks". */
function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

/**
 * One card per weekday: the bars (done, then stuck, then open) and a short line,
 * such as "All 5 done", "4 of 8 done, 2 stuck", "8 planned" or "6 planned, 1 stuck".
 * Every task due that day counts, snoozed ones included.
 */
export function dayCards(tasks: Task[]): {
  day: string;
  isToday: boolean;
  bars: BarKind[];
  line: string;
  /** The full meaning in words, for screen readers. */
  spoken: string;
}[] {
  return WEEK.map((day) => {
    const kinds = tasks.filter((t) => t.due === day).map(barKind);
    const bars = [...kinds].sort((a, b) => BAR_ORDER.indexOf(a) - BAR_ORDER.indexOf(b));
    const total = bars.length;
    const done = bars.filter((k) => k === "done").length;
    const stuck = bars.filter((k) => k === "stuck").length;
    const stuckPart = stuck > 0 ? `, ${stuck} stuck` : "";

    let line: string;
    if (total === 0) line = "Nothing planned";
    else if (done === total) line = `All ${total} done`;
    else if (day <= TODAY || done > 0) line = `${done} of ${total} done${stuckPart}`;
    else line = `${total} planned${stuckPart}`;

    const spoken = `${formatLongDay(day)}${day === TODAY ? ", today" : ""}: ${plural(total, "task")}, ${done} done, ${stuck} stuck, ${total - done - stuck} still open.`;
    return { day, isToday: day === TODAY, bars, line, spoken };
  });
}

/** Tasks due today that aren't snoozed (done ones included), for "Top work today". */
export function tasksDueToday(tasks: Task[]): Task[] {
  return tasks.filter((t) => t.due === TODAY && (t.status === "Done" || !isSnoozed(t)));
}

/** Open stuck tasks, most pressing first. */
export function stuckTasks(tasks: Task[]): Task[] {
  return sortTasks(tasks.filter((t) => isOpen(t) && isStuck(t)));
}

/** Follow `blockedByTaskId` back to the task at the start of the chain. */
export function rootProblem(tasks: Task[], task: Task): Task {
  let current = task;
  const seen = new Set<string>([task.id]);
  while (current.blockedByTaskId) {
    const next = tasks.find((t) => t.id === current.blockedByTaskId);
    if (!next || seen.has(next.id)) break;
    seen.add(next.id);
    current = next;
  }
  return current;
}

/**
 * Stuck tasks grouped by the problem at the start of their chain.
 * The problem holding up the most tasks comes first.
 */
export function stuckProblems(tasks: Task[]): { root: Task; tasks: Task[] }[] {
  const groups: { root: Task; tasks: Task[] }[] = [];
  for (const task of stuckTasks(tasks)) {
    const root = rootProblem(tasks, task);
    const group = groups.find((g) => g.root.id === root.id);
    if (group) group.tasks.push(task);
    else groups.push({ root, tasks: [task] });
  }
  return groups.sort((a, b) => b.tasks.length - a.tasks.length);
}

/**
 * The basic summary, worked out from the data: exactly 3 short bullets.
 * Used until the AI summary is added, and whenever the AI isn't available.
 */
export function basicSummary(tasks: Task[], newTasks: NewTask[]): string[] {
  const today = tasksDueToday(tasks);
  const done = today.filter((t) => t.status === "Done").length;
  const first =
    today.length === 0
      ? "No tasks are due today."
      : done === today.length
        ? `All ${plural(today.length, "task")} due today are done.`
        : `${done} of ${plural(today.length, "task")} ${today.length === 1 ? "is" : "are"} done today.`;

  const stuck = stuckTasks(tasks);
  const biggest = stuckProblems(tasks)[0];
  let second: string;
  if (stuck.length === 0) second = "Nothing is stuck.";
  else if (stuck.length === 1) second = `1 task is stuck: "${stuck[0].title}".`;
  else if (biggest && biggest.tasks.length > 1)
    second = `${stuck.length} tasks are stuck, ${biggest.tasks.length} of them because of "${biggest.root.title}".`;
  else second = `${stuck.length} tasks are stuck, each for a different reason.`;

  const waiting = countNewToSort(newTasks);
  const third =
    waiting === 0
      ? "All new tasks are sorted."
      : `${plural(waiting, "new task")} ${waiting === 1 ? "is" : "are"} waiting to be sorted.`;

  return [first, second, third];
}

/** "11:20 am", "Mon 14 Dec" or "just now": when a stuck task got stuck. `null` if unknown. */
export function stuckWhen(task: Task): string | null {
  if (!task.stuckSince) return null;
  const since = task.stuckSince.replace(/^Today, /, "");
  return since === "Just now" ? "just now" : since;
}

/** What a stuck member is waiting for, in their own words. */
export function waitingForText(task: Task): string {
  if (task.status === "Need help") {
    return task.waitingFor ? `Help with ${midSentence(task.waitingFor)}` : "Help, but hasn't said with what";
  }
  return task.waitingFor ?? "Hasn't said yet";
}

export type AttentionItem =
  | { kind: "new"; id: string; title: string; note: string; label: Label }
  | { kind: "immediate"; id: string; title: string; note: string; label: Label }
  | { kind: "maybeDone"; id: string; title: string; note: string; label: Label };

/**
 * "Needs your attention": unsorted new tasks labelled Immediate, open Immediate tasks,
 * and open tasks where a message suggests they're done.
 * `keepIds` are tasks just changed here: they stay in place so Undo can be offered.
 */
export function attentionItems(
  tasks: Task[],
  newTasks: NewTask[],
  keepIds: string[] = [],
): AttentionItem[] {
  const fresh: AttentionItem[] = newTasks
    .filter((n) => n.suggested.label === "Immediate")
    .map((n) => ({
      kind: "new",
      id: n.id,
      title: n.title,
      note: `New from ${n.sourceDetail}`,
      label: n.suggested.label,
    }));

  const kept = (t: Task) => isOpen(t) || keepIds.includes(t.id);
  const maybeDone = sortTasks(tasks.filter((t) => kept(t) && (t.maybeDone || keepIds.includes(t.id))));
  const maybeIds = maybeDone.map((t) => t.id);

  const immediate: AttentionItem[] = sortTasks(
    tasks.filter((t) => isOpen(t) && t.label === "Immediate" && !maybeIds.includes(t.id)),
  ).map((t) => {
    const when = isStuck(t) ? stuckWhen(t) : null;
    const state = isStuck(t)
      ? `${t.status.toLowerCase()}${when ? ` since ${when}` : ""}`
      : t.status.toLowerCase();
    return { kind: "immediate", id: t.id, title: t.title, note: `${t.owner}, ${state}`, label: t.label };
  });

  const done: AttentionItem[] = maybeDone.map((t) => ({
    kind: "maybeDone",
    id: t.id,
    title: t.title,
    note: t.maybeDone
      ? `${t.maybeDone.by} wrote "${t.maybeDone.text}"`
      : `${t.owner}, ${t.status.toLowerCase()}`,
    label: t.label,
  }));

  return [...fresh, ...immediate, ...done];
}

/** Sort order for "Top work today": stuck first, then other open work, then done; then label and date. */
function topWorkRank(task: Task): number {
  return task.status === "Done" ? 2 : isStuck(task) ? 0 : 1;
}

/**
 * "Top work today": tasks due today, grouped by member.
 * The member with the most pressing task comes first; ties keep the order of `people`.
 */
export function topWorkByMember(
  tasks: Task[],
  people: string[],
): { member: string; tasks: Task[] }[] {
  const sorted = sortTasks(tasksDueToday(tasks)).sort((a, b) => topWorkRank(a) - topWorkRank(b));
  const groups: { member: string; tasks: Task[] }[] = [];
  for (const task of sorted) {
    const group = groups.find((g) => g.member === task.owner);
    if (group) group.tasks.push(task);
    else groups.push({ member: task.owner, tasks: [task] });
  }
  const first = (g: { tasks: Task[] }) => sorted.indexOf(g.tasks[0]);
  const sameRank = (a: Task, b: Task) =>
    topWorkRank(a) === topWorkRank(b) && a.label === b.label && a.due === b.due;
  return groups.sort((a, b) =>
    sameRank(a.tasks[0], b.tasks[0])
      ? people.indexOf(a.member) - people.indexOf(b.member)
      : first(a) - first(b),
  );
}

/** "4 of 8 done" */
export function doneOfText(tasks: Task[]): string {
  const done = tasks.filter((t) => t.status === "Done").length;
  return `${done} of ${tasks.length} done`;
}

/** Colours for a status in "What happened today". It also shows "New" and "Snoozed". */
export function activityStatusClass(status: string): string {
  if ((STATUSES as readonly string[]).includes(status)) return STATUS_CLASS[status as Status];
  if (status === "New") return "bg-urgent/35 text-ink";
  return "bg-canwait text-canwait-ink";
}

// ---------- Search ----------

export const SEARCH_FILTERS = ["Everything", "Tasks", "Comments"] as const;
export type SearchFilter = (typeof SEARCH_FILTERS)[number];

/** A comment that was found, with the task it belongs to. */
export type FoundComment = { task: Task; comment: Comment; index: number };

export type SearchResults = { tasks: Task[]; comments: FoundComment[] };

/** The words to search for, without extra spaces. */
export function cleanSearch(query: string): string {
  return query.trim().replace(/\s+/g, " ");
}

function includesWord(text: string, word: string): boolean {
  return text.toLowerCase().includes(word.toLowerCase());
}

/**
 * Search task titles, messages and owner names, and comments.
 * Tasks are sorted as everywhere else; comments follow their task's order, newest first.
 */
export function searchTasks(tasks: Task[], query: string): SearchResults {
  const word = cleanSearch(query);
  if (!word) return { tasks: [], comments: [] };
  const sorted = sortTasks(tasks);
  return {
    tasks: sorted.filter((t) => [t.title, t.message, t.owner].some((s) => includesWord(s, word))),
    comments: sorted.flatMap((task) =>
      newestFirst(task.comments.map((comment, index) => ({ task, comment, index }))).filter(
        (found) => includesWord(found.comment.text, word),
      ),
    ),
  };
}

/** The number on each filter button: "Everything, 4", "Tasks, 2", "Comments, 2". */
export function searchCounts(results: SearchResults): Record<SearchFilter, number> {
  return {
    Everything: results.tasks.length + results.comments.length,
    Tasks: results.tasks.length,
    Comments: results.comments.length,
  };
}

/** Should a found task also show its message? Only when the message matches and the title doesn't. */
export function showMessageInResult(task: Task, query: string): boolean {
  const word = cleanSearch(query);
  return word !== "" && !includesWord(task.title, word) && includesWord(task.message, word);
}

/** Split text into pieces, marking the pieces that match the search, so they can be highlighted. */
export function highlightParts(text: string, query: string): { text: string; found: boolean }[] {
  const word = cleanSearch(query).toLowerCase();
  if (!word) return [{ text, found: false }];
  const lower = text.toLowerCase();
  const parts: { text: string; found: boolean }[] = [];
  let from = 0;
  let at = lower.indexOf(word);
  while (at !== -1) {
    if (at > from) parts.push({ text: text.slice(from, at), found: false });
    parts.push({ text: text.slice(at, at + word.length), found: true });
    from = at + word.length;
    at = lower.indexOf(word, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), found: false });
  return parts;
}

/** "due today", "due Wed 16 Dec", or "done" for a finished task. */
export function dueText(task: Task): string {
  if (task.status === "Done") return "done";
  return task.due === TODAY ? "due today" : `due ${formatDay(task.due)}`;
}

/** The small line under a found task, after the owner's name: "due today, from Slack, v2.1". */
export function searchTaskDetails(task: Task): string {
  const tool = toolOf(task);
  return [dueText(task), tool ? `from ${toolInSentence(tool)}` : "added in WorkRadar", task.release]
    .filter(Boolean)
    .join(", ");
}

// ---------- Summary screen ----------

/** "Wed 16" */
export function shortDay(iso: string): string {
  return formatDay(iso).split(" ").slice(0, 2).join(" ");
}

/** How many steps a task is from the start of its chain (0 for the start itself). */
function chainDepth(tasks: Task[], task: Task): number {
  let depth = 0;
  let current = task;
  const seen = new Set<string>([task.id]);
  while (current.blockedByTaskId) {
    const next = tasks.find((t) => t.id === current.blockedByTaskId);
    if (!next || seen.has(next.id)) break;
    seen.add(next.id);
    current = next;
    depth++;
  }
  return depth;
}

export type ProblemRow = {
  /** The task at the start of the chain. */
  root: Task;
  /** "Payment provider hasn't replied", or the task's title when no problem was written down. */
  problem: string;
  /** The people whose stuck tasks this problem holds up, in chain order. */
  people: string[];
  /** "Today, 11:20 am" or "Mon 14 Dec". */
  since: string;
  nextStep: string;
  /** Someone outside the team at the very start, such as "Payment provider". */
  outside: string | null;
  /** Who waits for whom: the start of the chain first. */
  chain: Task[];
};

/**
 * "What is stuck": one row per problem, not per task.
 * The problem holding up the most people comes first, then the one with the most tasks.
 */
export function problemRows(tasks: Task[]): ProblemRow[] {
  return stuckProblems(tasks)
    .map(({ root, tasks: stuck }) => {
      const chain = [root, ...stuck.filter((t) => t.id !== root.id)].sort(
        (a, b) => chainDepth(tasks, a) - chainDepth(tasks, b),
      );
      const people = [...new Set(chain.filter((t) => stuck.includes(t)).map((t) => t.owner))];
      return {
        root,
        problem: root.problem ?? root.title,
        people,
        since: root.stuckSince ?? stuck[0].stuckSince ?? "Not known",
        nextStep: root.nextStep ?? "No next step yet",
        outside: root.outsideParty,
        chain,
      };
    })
    // stuckProblems already puts the problem with the most tasks first; this keeps that order for ties.
    .sort((a, b) => b.people.length - a.people.length);
}

/** "2 people" */
export function peopleText(count: number): string {
  return `${count} ${count === 1 ? "person" : "people"}`;
}

/** "2 problems, 3 tasks." */
export function problemCountText(tasks: Task[]): string {
  const problems = stuckProblems(tasks).length;
  return `${plural(problems, "problem")}, ${plural(stuckTasks(tasks).length, "task")}.`;
}

/** "Waiting for the payment provider's reply", shown in each step of a chain. */
export function chainStepText(task: Task): string {
  if (task.status === "Need help") return waitingForText(task);
  return task.waitingFor ? `Waiting for ${midSentence(task.waitingFor)}` : "Hasn't said what is holding this up";
}

/** The note for one member in "Today by member": about their most pressing open task today. */
function memberNote(open: Task | undefined): string {
  if (!open) return "Nothing open today";
  if (isStuck(open)) return chainStepText(open);
  if (open.maybeDone) return `"${open.title}" may be done, please confirm`;
  return `"${open.title}" is ${open.status.toLowerCase()}`;
}

/** "Today by member": how many of each member's tasks due today are done, and a short note. */
export function todayByMember(
  tasks: Task[],
  people: string[],
): { member: string; done: string; note: string }[] {
  return topWorkByMember(tasks, people).map((group) => {
    const done = group.tasks.filter((t) => t.status === "Done").length;
    return {
      member: group.member,
      done: `${done} of ${group.tasks.length}`,
      note: memberNote(group.tasks.find((t) => t.status !== "Done")),
    };
  });
}

/** "New tasks to sort": how many new tasks have each suggested label. */
export function newTasksByLabel(newTasks: NewTask[]): { label: Label; count: number }[] {
  return LABELS.map((label) => ({
    label,
    count: newTasks.filter((n) => n.suggested.label === label).length,
  }));
}

/** "Coming up this week": the days after today, how many tasks each has, and its main work. */
export function comingUp(tasks: Task[]): { day: string; count: number; main: string }[] {
  return WEEK.filter((day) => day > TODAY).map((day) => {
    const due = tasks.filter((t) => t.due === day);
    const main = sortTasks(due.filter((t) => t.status !== "Done"))
      .slice(0, 3)
      .map((t) => t.title)
      .join(", ");
    return { day, count: due.length, main: main || "Nothing open" };
  });
}

// ---------- The AI summary ----------

/** How the summary was written: by the AI, or by these rules when the AI isn't available. */
export type SavedSummary =
  | {
      kind: "ai";
      lines: string[];
      at: string;
      /** The facts the AI was given, one per line. Used to tell when the summary is out of date. */
      basedOn?: string;
    }
  | { kind: "basic" };

/** Limits on what the browser may send to the server, so a request stays small. */
export const SUMMARY_LIMITS = { maxFacts: 12, maxFactLength: 300, maxBodyLength: 5000 } as const;

/**
 * The facts the AI may use. The app counts; the AI only writes.
 * Only these sentences are sent, never the tasks themselves.
 */
export function summaryFacts(tasks: Task[], newTasks: NewTask[]): string[] {
  const facts: string[] = [];
  const today = tasksDueToday(tasks);
  const done = today.filter((t) => t.status === "Done").length;
  facts.push(`${done} of ${plural(today.length, "task")} due today are done.`);

  const rows = problemRows(tasks);
  const stuck = stuckTasks(tasks).length;
  facts.push(
    stuck === 0
      ? "Nothing is stuck."
      : `${plural(stuck, "task")} ${stuck === 1 ? "is" : "are"} stuck, because of ${plural(rows.length, "problem")}.`,
  );
  for (const row of rows) {
    facts.push(
      `Stuck problem: ${row.problem}. It holds up ${row.people.join(" and ")}. Next step: ${row.nextStep}.`,
    );
  }

  for (const t of tasks.filter((t) => isOpen(t) && t.maybeDone)) {
    facts.push(`A message from ${t.maybeDone!.by} suggests "${t.title}" may be done, but no one has confirmed it.`);
  }

  const requests = newTasks.filter((n) => n.kind === "Request").length;
  facts.push(
    newTasks.length === 0
      ? "All new tasks are sorted."
      : `${plural(newTasks.length, "new task")} wait to be sorted: ${plural(requests, "request")} and ${plural(newTasks.length - requests, "promise")}.`,
  );

  const next = comingUp(tasks)[0];
  if (next) facts.push(`Tomorrow, ${formatLongDay(next.day)}, has ${plural(next.count, "task")} planned.`);

  return facts.slice(0, SUMMARY_LIMITS.maxFacts).map((f) => f.slice(0, SUMMARY_LIMITS.maxFactLength));
}

/**
 * Check what the AI wrote. Returns exactly 3 clean sentences, or `null` if the answer is wrong,
 * so the basic summary is shown instead.
 */
export function parseAiSummary(text: unknown): string[] | null {
  if (typeof text !== "string") return null;
  const clean = text.replace(/\*\*|__|`/g, "").trim();
  let lines = clean
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  if (lines.length === 1) lines = lines[0].split(/(?<=[.!?])\s+/);
  const ok =
    lines.length === 3 &&
    lines.every((line) => line.length >= 10 && line.length <= 220 && /[.!?]$/.test(line));
  return ok ? lines : null;
}

/** The small line under the Summary heading. */
export function summaryNote(saved: SavedSummary | null, writing: boolean, newTasks: NewTask[]): string {
  const day = formatTodayLine(TODAY);
  if (writing) return `${day}. Writing the summary…`;
  if (saved?.kind === "ai")
    return `${day}. Written by AI at ${saved.at} from this week's tasks and ${plural(newTasks.length, "new message")}.`;
  return `${day}. Basic summary. AI isn't available right now.`;
}

/** The small label beside the summary on Today. A basic summary is never labelled "Written by AI". */
export function summaryLabel(saved: SavedSummary | null, writing: boolean): string {
  if (writing) return "Writing the summary…";
  return saved?.kind === "ai" ? "Written by AI" : "Basic summary. AI isn't available right now.";
}

/** The 3 lines to show: the AI's when it wrote them, otherwise the basic summary from today's data. */
export function summaryLines(saved: SavedSummary | null, tasks: Task[], newTasks: NewTask[]): string[] {
  return saved?.kind === "ai" ? saved.lines : basicSummary(tasks, newTasks);
}

/** The facts as one piece of text, saved with an AI summary to tell later whether anything changed. */
export function factsKey(facts: string[]): string {
  return facts.join("\n");
}

/**
 * An AI summary is out of date when the facts worked out from today's tasks and new tasks
 * are no longer the ones it was written from. A basic summary is always worked out fresh.
 * Changes the facts don't cover, such as a new comment, don't make it out of date.
 */
export function isSummaryOutOfDate(
  saved: SavedSummary | null,
  tasks: Task[],
  newTasks: NewTask[],
): boolean {
  if (saved?.kind !== "ai") return false;
  return saved.basedOn !== factsKey(summaryFacts(tasks, newTasks));
}

// ---------- New tasks screen ----------

/** What "Add a task" starts with: the first member, due tomorrow, Important, Client request. */
export function newTaskDefaults(members: string[]): {
  owner: string;
  due: string;
  label: Label;
  type: TaskType;
} {
  return { owner: members[0], due: TOMORROW, label: "Important", type: "Client request" };
}

/** The longest title "Add a task" accepts. */
export const TITLE_MAX_LENGTH = 120;

/** A title without extra spaces. Empty means the title is missing. */
export function cleanTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ");
}

/**
 * The rows on the New tasks screen: tasks still to sort, plus the ones just added or removed,
 * each put back at the row it had, so a row stays in place with Undo.
 */
export function newTaskRows<T extends { id: string }>(
  toSort: T[],
  recent: { item: T; row: number }[],
): T[] {
  const rows = [...toSort];
  for (const { item, row } of [...recent].sort((a, b) => a.row - b.row)) {
    rows.splice(Math.min(row, rows.length), 0, item);
  }
  return rows;
}

/**
 * Where an undone new task goes back in the list still to sort:
 * after every row above it that is still waiting to be sorted.
 */
export function positionToSort(rowIds: string[], recentIds: string[], id: string): number {
  const row = Math.max(rowIds.indexOf(id), 0);
  return rowIds.slice(0, row).filter((rowId) => !recentIds.includes(rowId)).length;
}

/** "5 to sort" */
export function toSortText(newTasks: NewTask[]): string {
  return `${countNewToSort(newTasks)} to sort`;
}

/** "Added 5 tasks to the plan." */
export function addedAllText(count: number): string {
  return `Added ${plural(count, "task")} to the plan.`;
}

// ---------- My tasks and Team plan (the member view) ----------

/** The member whose screen My tasks is. */
export const MEMBER = "Ravi";

/** Sort by due date (soonest first), then by label (Immediate first). Returns a new list. */
export function sortByDue<T extends { label: Label; due: string }>(tasks: T[]): T[] {
  return [...tasks].sort(
    (a, b) => a.due.localeCompare(b.due) || LABELS.indexOf(a.label) - LABELS.indexOf(b.label),
  );
}

/**
 * One member's open tasks, soonest first.
 * `keepIds` are tasks whose status was just changed on this screen: they stay in place,
 * even if now Done, until the user leaves.
 */
export function myTasks(tasks: Task[], owner: string, keepIds: string[] = []): Task[] {
  return sortByDue(
    tasks.filter((t) => t.owner === owner && (isOpen(t) || keepIds.includes(t.id))),
  );
}

/** How many of a member's tasks are open. */
export function countMyOpen(tasks: Task[], owner: string): number {
  return tasks.filter((t) => t.owner === owner && isOpen(t)).length;
}

/** "8 open tasks" */
export function openTasksText(count: number): string {
  return `${count} open ${count === 1 ? "task" : "tasks"}`;
}

/**
 * Team plan: everyone else's open tasks, soonest first. Missed tasks (due before today)
 * are left out. A screen shows only the title, due date and release of each.
 */
export function teamPlan(tasks: Task[], member: string): Task[] {
  return sortByDue(tasks.filter((t) => t.owner !== member && isOpen(t) && !isPast(t.due)));
}

/** "Today", or "Wed 16 Dec". */
export function dueDayText(iso: string): string {
  return iso === TODAY ? "Today" : formatDay(iso);
}

/** "v2.1", or "None" when a task has no release. */
export function releaseText(release: Release | null): string {
  return release ?? "None";
}

/** The small line under a task's title: "Bug, from Slack, v2.1" or "Routine, from GitHub". */
export function typeSourceRelease(task: Task): string {
  const tool = toolOf(task);
  return [task.type, tool ? `from ${tool}` : "added in WorkRadar", task.release]
    .filter(Boolean)
    .join(", ");
}

/** The comments button: "3 comments", "1 comment", or "Comment" when there are none. */
export function commentsButtonText(count: number): string {
  if (count === 0) return "Comment";
  return `${count} ${count === 1 ? "comment" : "comments"}`;
}

/**
 * The question a member answers when a task is stuck, so the manager knows why.
 * `null` for statuses that aren't stuck.
 */
export function waitingQuestion(status: Status): string | null {
  if (status === "Stuck" || status === "Waiting on client") return "What or who are you waiting for?";
  if (status === "Need help") return "What do you need help with?";
  return null;
}

// ---------- Close the day ----------

/** Why a task due today wasn't done. */
export const REASONS = [
  "Waiting on someone outside",
  "Waiting for another task",
  "Not tested yet",
  "Too much work",
  "Plan changed",
] as const;
export type Reason = (typeof REASONS)[number];

/** A missed task as saved when the day was closed. */
export type MissedTask = {
  taskId: string;
  title: string;
  owner: string;
  reason: Reason;
  /** The date the task was first due. */
  firstDue: string;
  /** The date it was moved to. */
  newDue: string;
};

/** What "Save and close" saves. A day can be closed once. */
export type ClosedDay = {
  day: string;
  done: { taskId: string; title: string; owner: string }[];
  missed: MissedTask[];
  /** "2 of these 3 tasks are late because of …", or null when no one task holds up others. */
  cause: string | null;
};

/** "Not done": every task due today that isn't done or snoozed, most pressing first. */
export function notDoneToday(tasks: Task[]): Task[] {
  return sortTasks(
    tasks.filter((t) => t.due === TODAY && t.status !== "Done" && !isSnoozed(t)),
  );
}

/** "Done": tasks due today that are finished. */
export function doneToday(tasks: Task[]): Task[] {
  return sortTasks(tasks.filter((t) => t.due === TODAY && t.status === "Done"));
}

/**
 * The reason filled in from the status. Stuck with another task blocking it: waiting for
 * another task. Other stuck tasks: waiting on someone outside. Ready to check: not tested yet.
 * Anything else: too much work.
 */
export function suggestedReason(tasks: Task[], task: Task): Reason {
  if (isStuck(task)) {
    const blocked = task.blockedByTaskId !== null && tasks.some((t) => t.id === task.blockedByTaskId);
    return blocked ? "Waiting for another task" : "Waiting on someone outside";
  }
  if (task.status === "Ready to check") return "Not tested yet";
  return "Too much work";
}

/** A missed task's new date starts as tomorrow. */
export const CLOSE_NEW_DATE = TOMORROW;

/** "Tuesday, 15 December. 5 tasks done, 3 not done." */
export function closeHeadline(done: number, notDone: number): string {
  return `${formatTodayLine(TODAY)}. ${plural(done, "task")} done, ${notDone} not done.`;
}

/**
 * When one unfinished task holds up others in the "Not done" list:
 * `2 of these 3 tasks are late because of "Payment page shows an error".`
 */
export function lateCauseText(tasks: Task[], notDone: Task[]): string | null {
  const groups = new Map<string, { root: Task; count: number }>();
  for (const task of notDone) {
    const root = rootProblem(tasks, task);
    const group = groups.get(root.id) ?? { root, count: 0 };
    group.count++;
    groups.set(root.id, group);
  }
  const biggest = [...groups.values()]
    .filter((g) => g.count >= 2 && g.root.status !== "Done")
    .sort((a, b) => b.count - a.count)[0];
  if (!biggest) return null;
  return `${biggest.count} of these ${plural(notDone.length, "task")} are late because of "${biggest.root.title}".`;
}

/** True when today has already been closed. */
export function isDayClosed(closed: ClosedDay | null): boolean {
  return closed?.day === TODAY;
}

/** "5 tasks done, 3 missed." */
export function closedResultText(closed: ClosedDay): string {
  return `${plural(closed.done.length, "task")} done, ${closed.missed.length} missed.`;
}

/** "Why tasks were missed": each reason used, with how many tasks, in the order of REASONS. */
export function missedReasons(missed: MissedTask[]): { reason: Reason; count: number }[] {
  return REASONS.map((reason) => ({
    reason,
    count: missed.filter((m) => m.reason === reason).length,
  })).filter((r) => r.count > 0);
}

/** "1 task" or "2 tasks". */
export function tasksText(count: number): string {
  return plural(count, "task");
}

// ---------- Plan ----------

export const PLAN_VIEWS = ["Week", "Sprint", "Month"] as const;
export type PlanView = (typeof PLAN_VIEWS)[number];

/** The sprint: 14 to 25 December 2026, working days only (Monday to Friday). */
export const SPRINT_DAYS: string[] = (() => {
  const days: string[] = [];
  for (let day: string = WEEK[0]; day <= "2026-12-25"; day = addDays(day, 1)) {
    if (weekdayOf(day) >= 1 && weekdayOf(day) <= 5) days.push(day);
  }
  return days;
})();

/** The month shown in the Month view: the month TODAY is in. */
export const PLAN_MONTH = TODAY.slice(0, 7);

/** "14 to 18 December", for two days in the same month. */
function rangeText(first: string, last: string): string {
  const month = MONTH_NAMES[toDate(last).getUTCMonth()];
  return `${toDate(first).getUTCDate()} to ${toDate(last).getUTCDate()} ${month}`;
}

/** One week of the month view: Monday to Sunday, cut to the days inside the month. */
export type PlanWeek = { first: string; last: string; label: string; isThisWeek: boolean };

/** The weeks of a month ("2026-12"), Monday first, one column each in the Month view. */
export function monthWeeks(month: string): PlanWeek[] {
  const days = calendarDays(month);
  const weeks: PlanWeek[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const inMonth = days.slice(i, i + 7).filter((d): d is string => d !== null);
    const first = inMonth[0];
    const last = inMonth[inMonth.length - 1];
    weeks.push({
      first,
      last,
      label: first === last ? `${toDate(first).getUTCDate()} ${MONTH_NAMES[toDate(first).getUTCMonth()]}` : rangeText(first, last),
      isThisWeek: first <= TODAY && TODAY <= last,
    });
  }
  return weeks;
}

/** The days a Week or Sprint view shows, one column each. */
export function planDays(view: Exclude<PlanView, "Month">): string[] {
  return view === "Week" ? [...WEEK] : SPRINT_DAYS;
}

/** Does this due date fall inside the view? */
function inPlanView(view: PlanView, day: string): boolean {
  if (view === "Month") return day.startsWith(PLAN_MONTH);
  return planDays(view).includes(day);
}

/** The line under the Plan heading: "14 to 18 December, 32 tasks" or "December 2026, 32 tasks". */
export function planHeadline(tasks: Task[], owners: string[], view: PlanView): string {
  const count = tasks.filter((t) => owners.includes(t.owner) && inPlanView(view, t.due)).length;
  const range =
    view === "Month"
      ? formatMonth(PLAN_MONTH)
      : rangeText(planDays(view)[0], planDays(view)[planDays(view).length - 1]);
  return `${range}, ${plural(count, "task")}`;
}

/** A column heading in the Week and Sprint views: "Mon 14", or "Tue 15, today". */
export function planDayText(iso: string): string {
  const short = formatDay(iso).split(" ").slice(0, 2).join(" ");
  return iso === TODAY ? `${short}, today` : short;
}

/** How many of the team's tasks are due on one day, done ones included: "5 tasks". */
export function planDayCount(tasks: Task[], owners: string[], day: string): string {
  return plural(tasks.filter((t) => owners.includes(t.owner) && t.due === day).length, "task");
}

/** One owner's tasks on one day, done ones included, sorted by label. */
export function planCell(tasks: Task[], owner: string, day: string): Task[] {
  return sortTasks(tasks.filter((t) => t.owner === owner && t.due === day));
}

/** One owner's tasks in one week of the Month view, with support counted separately. */
export function planWeekCount(
  tasks: Task[],
  owner: string,
  week: PlanWeek,
): { tasks: number; support: number } {
  return planCount(tasks, owner, (day) => week.first <= day && day <= week.last);
}

/** The two lines of the plan check under a name: "9 tasks this week" and "+ 2 urgent support". */
export function planCheckLines(check: { tasks: number; support: number }): {
  main: string;
  support: string | null;
} {
  return {
    main: `${plural(check.tasks, "task")} this week`,
    support: check.support > 0 ? `+ ${check.support} urgent support` : null,
  };
}

/** A Month view cell: "9 tasks" and "+ 2 support", or "Nothing planned". */
export function planWeekText(count: { tasks: number; support: number }): {
  main: string;
  support: string | null;
  empty: boolean;
} {
  if (count.tasks + count.support === 0) {
    return { main: "Nothing planned", support: null, empty: true };
  }
  return {
    empty: false,
    main: plural(count.tasks, "task"),
    support: count.support > 0 ? `+ ${count.support} support` : null,
  };
}

/** How a task card looks on the plan: done ones are green, the rest take their label's colours. */
export function planCardClass(task: Task): string {
  return task.status === "Done" ? "bg-done text-done-ink" : LABEL_INFO[task.label].className;
}

/**
 * The small line on a task card in the plan: "Urgent, v2.1, support, stuck" or "v2.1, done".
 * The label is written out so its meaning never depends on colour alone.
 */
export function planCardDetail(task: Task): string {
  const done = task.status === "Done";
  const state = done
    ? "done"
    : isSnoozed(task)
      ? "snoozed"
      : isStuck(task) || task.status === "Ready to check"
        ? task.status.toLowerCase()
        : null;
  return [done ? null : task.label, task.release, task.support ? "support" : null, state]
    .filter(Boolean)
    .join(", ");
}

// ---------- Progress ----------

export const PROGRESS_VIEWS = ["Today", "Week", "Month"] as const;
export type ProgressView = (typeof PROGRESS_VIEWS)[number];

/** What one square on Progress shows. */
export type ProgressKind = "done" | "missed" | "planned";

export const PROGRESS_KIND_TEXT: Record<ProgressKind, string> = {
  done: "Done",
  missed: "Missed",
  planned: "Still planned",
};

/** One square: one task, on the day it was first due. */
export type ProgressSquare = { task: Task; kind: ProgressKind; reason: Reason | null };

/** A column on Progress: one day (Today and Week) or one week of the month (Month). */
export type ProgressColumn = { first: string; last: string; label: string; spoken: string; isCurrent: boolean };

/** The first and last day each view covers. */
function progressRange(view: ProgressView): { first: string; last: string } {
  if (view === "Today") return { first: TODAY, last: TODAY };
  if (view === "Week") return { first: WEEK[0], last: WEEK[WEEK.length - 1] };
  const weeks = monthWeeks(PLAN_MONTH);
  return { first: weeks[0].first, last: weeks[weeks.length - 1].last };
}

/** The columns of each view. */
export function progressColumns(view: ProgressView): ProgressColumn[] {
  if (view === "Month") {
    return monthWeeks(PLAN_MONTH).map((week) => ({
      first: week.first,
      last: week.last,
      label: week.label,
      spoken: `${week.label}${week.isThisWeek ? ", this week" : ""}`,
      isCurrent: week.isThisWeek,
    }));
  }
  const days = view === "Today" ? [TODAY] : [...WEEK];
  return days.map((day) => ({
    first: day,
    last: day,
    label: planDayText(day),
    spoken: `${formatLongDay(day)}${day === TODAY ? ", today" : ""}`,
    isCurrent: day === TODAY,
  }));
}

/** A missed task stays on the day it was first due, even after Close the day moves it. */
export function progressDay(task: Task): string {
  return task.firstDue ?? task.due;
}

/** Missed if it was saved as missed when the day was closed, done if finished, otherwise still planned. */
function progressSquare(task: Task, closed: ClosedDay | null): ProgressSquare {
  const missed = closed?.missed.find((m) => m.taskId === task.id);
  if (missed) return { task, kind: "missed", reason: missed.reason };
  return { task, kind: task.status === "Done" ? "done" : "planned", reason: null };
}

const PROGRESS_ORDER: ProgressKind[] = ["missed", "done", "planned"];

/** One owner's squares in one column: missed first, then done, then still planned. */
export function progressCell(
  tasks: Task[],
  closed: ClosedDay | null,
  owner: string,
  column: ProgressColumn,
): ProgressSquare[] {
  const inCell = sortTasks(
    tasks.filter((t) => {
      const day = progressDay(t);
      return t.owner === owner && column.first <= day && day <= column.last;
    }),
  ).map((t) => progressSquare(t, closed));
  return PROGRESS_ORDER.flatMap((kind) => inCell.filter((s) => s.kind === kind));
}

export type ProgressCounts = { done: number; missed: number; planned: number; total: number };

/** How many tasks are done, missed and still planned for the owners in the view. */
export function progressCounts(
  tasks: Task[],
  closed: ClosedDay | null,
  owners: string[],
  view: ProgressView,
): ProgressCounts {
  const { first, last } = progressRange(view);
  const squares = tasks
    .filter((t) => owners.includes(t.owner) && first <= progressDay(t) && progressDay(t) <= last)
    .map((t) => progressSquare(t, closed));
  const count = (kind: ProgressKind) => squares.filter((s) => s.kind === kind).length;
  return { done: count("done"), missed: count("missed"), planned: count("planned"), total: squares.length };
}

/** "This week: 10 done, 3 missed, 19 still planned. Each square is one task." */
export function progressHeadline(counts: ProgressCounts, view: ProgressView): string {
  const when = view === "Today" ? "Today" : view === "Week" ? "This week" : formatMonth(PLAN_MONTH);
  return `${when}: ${counts.done} done, ${counts.missed} missed, ${counts.planned} still planned. Each square is one task.`;
}

/** The missed tasks in the view, with the reasons saved at Close the day. */
export function progressMissed(closed: ClosedDay | null, owners: string[], view: ProgressView): MissedTask[] {
  const { first, last } = progressRange(view);
  return (closed?.missed ?? []).filter(
    (m) => owners.includes(m.owner) && first <= m.firstDue && m.firstDue <= last,
  );
}

/** "Why 3 tasks were missed", "Why 1 task was missed", or "Why tasks were missed" when none were. */
export function missedHeading(count: number): string {
  if (count === 0) return "Why tasks were missed";
  return `Why ${plural(count, "task")} ${count === 1 ? "was" : "were"} missed`;
}

/** What a square means, in words: `"Payment page shows an error", missed: Waiting on someone outside`. */
export function progressSquareText(square: ProgressSquare): string {
  const state = PROGRESS_KIND_TEXT[square.kind].toLowerCase();
  return `"${square.task.title}", ${state}${square.reason ? `: ${square.reason}` : ""}`;
}
