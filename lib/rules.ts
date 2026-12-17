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

// ---------- Shapes of the sample data in data/*.json ----------

export type Comment = { by: string; at: string; text: string };
/** Only lines added in the app have an id, so Undo can remove them. */
export type HistoryLine = { id?: string; at: string; text: string };

export type Task = {
  id: string;
  title: string;
  source: Tool;
  sourceDetail: string;
  message: string;
  type: TaskType;
  label: Label;
  owner: string;
  due: string;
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
  const week: readonly string[] = WEEK;
  const mine = tasks.filter((t) => t.owner === owner && week.includes(t.due));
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
    task.source === "Slack" || task.source === "Email"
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
  return [dueText(task), `from ${toolInSentence(task.source)}`, task.release]
    .filter(Boolean)
    .join(", ");
}
