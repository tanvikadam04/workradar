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
export type HistoryLine = { at: string; text: string };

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
  at: string;
  who: string;
  text: string;
  source: string;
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
