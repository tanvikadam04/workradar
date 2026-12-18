"use client";

// The one shared store. Every screen reads from here, so a change on one
// screen shows on all of them. It is saved in the browser's localStorage.

import { useSyncExternalStore } from "react";
import tasksData from "@/data/tasks.json";
import newTasksData from "@/data/new-tasks.json";
import peopleData from "@/data/people.json";
import activityData from "@/data/activity.json";
import syncData from "@/data/sync.json";
import {
  canDeleteComment,
  CLOSE_NEW_DATE,
  closedResultText,
  doneToday,
  factsKey,
  formatDay,
  isDayClosed,
  isStuck,
  lateCauseText,
  notDoneToday,
  suggestedReason,
  summaryFacts,
  TODAY,
  TOMORROW,
  waitingQuestion,
} from "@/lib/rules";
import type {
  ActivityLine,
  ClosedDay,
  MissedTask,
  Reason,
  Label,
  NewTask,
  Person,
  Release,
  SavedSummary,
  Status,
  Task,
  TaskType,
} from "@/lib/rules";

export type Viewer = "Neha" | "Ravi";

export type State = {
  tasks: Task[];
  newTasks: NewTask[];
  activity: ActivityLine[];
  /** Who is using the app: Neha (manager) or Ravi (member). */
  viewer: Viewer;
  /** Demo switches from the footer "Show an error" link: the two banners on Today. */
  demo: { slackDown: boolean; summaryFailed: boolean };
  /** The saved summary. `null` until it has been written once. */
  summary: SavedSummary | null;
  /** What "Save and close" saved. `null` until the day has been closed. */
  closedDay: ClosedDay | null;
};

export const PEOPLE = peopleData as Person[];

/** Fixed times for the demo: when the tools were last checked, and Slack's last update. */
export const SYNC = syncData as { lastChecked: string; slackLastUpdate: string };

const STORAGE_KEY = "workradar-v1";

function freshState(): State {
  // structuredClone gives each reset its own copy, so the sample data is never changed.
  return structuredClone({
    tasks: tasksData as Task[],
    newTasks: newTasksData as NewTask[],
    activity: activityData as ActivityLine[],
    viewer: "Neha",
    demo: { slackDown: false, summaryFailed: false },
    summary: null,
    closedDay: null,
  });
}

// ---------- The store itself ----------

/** What the server shows, and what the browser shows on its very first draw. */
const startState = freshState();

let state: State = startState;
let loadedFromBrowser = false;
const listeners = new Set<() => void>();

/** Read saved data once, only in the browser, after the page has opened. */
function loadSaved() {
  if (loadedFromBrowser || typeof window === "undefined") return;
  loadedFromBrowser = true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const fresh = freshState();
      const loaded = JSON.parse(saved) as Partial<State>;
      // Older saved data may miss a demo switch, so fill in any that are missing.
      state = { ...fresh, ...loaded, demo: { ...fresh.demo, ...loaded.demo } };
    }
  } catch {
    // Saved data is broken or blocked: keep the fresh sample data.
  }
}

function setState(change: (current: State) => State) {
  state = change(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage is full or blocked: the change still works until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  loadSaved();
  return state;
}

function getServerSnapshot() {
  return startState;
}

// ---------- Changes to tasks ----------

/**
 * What Undo needs: how to reverse only this one change, and the lines it added
 * to the task's history and to "What happened today". Anything changed later,
 * such as a new comment, is kept.
 */
export type UndoTicket = {
  taskId: string;
  revert: (current: Task) => Partial<Task>;
  historyId: string;
  activityId: string;
};

let nextId = 0;

/**
 * Change one task. Adds a line to its history and to "What happened today",
 * both with the time "Just now". When `activity` is null, only the history gets a line.
 * Returns what Undo needs.
 * By default Undo puts back the old values of the fields that changed;
 * pass `revert` to undo in another way.
 */
function changeTask(
  id: string,
  change: (task: Task) => Partial<Task>,
  describe: (
    task: Task,
    who: string,
  ) => { history: string; activity: string | null; status: string },
  revert?: (current: Task) => Partial<Task>,
): UndoTicket | null {
  const before = state.tasks.find((t) => t.id === id);
  if (!before) return null;
  const patch = change(before);
  // Only used to tell lines apart, never to decide what is due.
  const stamp = `${Date.now()}-${nextId++}`;
  const activityId = `change-${stamp}`;
  const historyId = `history-${stamp}`;
  const oldValues = Object.fromEntries(
    Object.keys(patch).map((key) => [key, before[key as keyof Task]]),
  ) as Partial<Task>;

  setState((s) => {
    const who = s.viewer;
    const words = describe(before, who);
    return {
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              ...patch,
              history: [{ id: historyId, at: "Just now", text: words.history }, ...t.history],
            }
          : t,
      ),
      activity:
        words.activity === null
          ? s.activity
          : [
              {
                id: activityId,
                at: "Just now",
                who,
                text: words.activity,
                source: "WorkRadar",
                status: words.status,
              },
              ...s.activity,
            ],
    };
  });
  return { taskId: id, revert: revert ?? (() => oldValues), historyId, activityId };
}

export const taskActions = {
  markDone(id: string) {
    return changeTask(
      id,
      () => ({ status: "Done", statusFrom: state.viewer, statusAt: "Just now", snoozedUntil: null }),
      (t, who) => ({
        history: `${who} marked it done`,
        activity: `Marked "${t.title}" done`,
        status: "Done",
      }),
    );
  },

  /** "Not yet": a message suggested the task is done, but it isn't. The task stays open. */
  notDoneYet(id: string) {
    return changeTask(
      id,
      () => ({ maybeDone: null }),
      (t, who) => ({
        history: `${who} said it isn't done yet`,
        activity: `Kept "${t.title}" open: not done yet`,
        status: t.status,
      }),
    );
  },

  /** Hide until tomorrow. */
  snooze(id: string) {
    return changeTask(
      id,
      () => ({ snoozedUntil: TOMORROW }),
      (t, who) => ({
        history: `${who} snoozed it until ${formatDay(TOMORROW)}`,
        activity: `Snoozed "${t.title}" until ${formatDay(TOMORROW)}`,
        status: "Snoozed",
      }),
    );
  },

  bringBack(id: string) {
    return changeTask(
      id,
      () => ({ snoozedUntil: null }),
      (t, who) => ({
        history: `${who} brought it back from snoozed`,
        activity: `Brought back "${t.title}"`,
        status: t.status,
      }),
    );
  },

  setOwner(id: string, owner: string) {
    return changeTask(
      id,
      () => ({ owner }),
      (t, who) => ({
        history: `${who} gave it to ${owner} instead of ${t.owner}`,
        activity: `Gave "${t.title}" to ${owner}`,
        status: t.status,
      }),
    );
  },

  setDue(id: string, due: string) {
    return changeTask(
      id,
      () => ({ due }),
      (t, who) => ({
        history: `${who} moved the due date from ${formatDay(t.due)} to ${formatDay(due)}`,
        activity: `Moved "${t.title}" to ${formatDay(due)}`,
        status: t.status,
      }),
    );
  },

  /**
   * The latest status wins. A newly stuck task starts its "stuck since" clock now.
   * If the new status asks a different question ("What do you need help with?"),
   * the old answer no longer fits, so it is cleared. Undo puts it back.
   */
  setStatus(id: string, status: Status) {
    return changeTask(
      id,
      (t) => ({
        status,
        statusFrom: state.viewer,
        statusAt: "Just now",
        stuckSince: isStuck({ ...t, status }) ? (isStuck(t) ? t.stuckSince : "Just now") : null,
        waitingFor: waitingQuestion(status) === waitingQuestion(t.status) ? t.waitingFor : null,
      }),
      (t, who) => ({
        history: `${who} changed the status from ${t.status} to ${status}`,
        activity: `Set "${t.title}" to ${status}`,
        status,
      }),
    );
  },

  /** A member's answer to "What or who are you waiting for?" or "What do you need help with?". */
  setWaitingFor(id: string, text: string) {
    return changeTask(
      id,
      () => ({ waitingFor: text }),
      (t, who) => {
        const what = t.status === "Need help" ? "Needs help with" : "Waiting for";
        return {
          history: `${who}: ${what.toLowerCase()} ${text}`,
          activity: `${what} "${text}" on "${t.title}"`,
          status: t.status,
        };
      },
    );
  },

  setLabel(id: string, label: Label) {
    return changeTask(
      id,
      () => ({ label }),
      (t, who) => ({
        history: `${who} changed the label from ${t.label} to ${label}`,
        activity: `Labelled "${t.title}" ${label}`,
        status: t.status,
      }),
    );
  },

  setType(id: string, type: TaskType) {
    return changeTask(
      id,
      () => ({ type }),
      (t, who) => ({
        history: `${who} changed the type from ${t.type} to ${type}`,
        activity: `Changed the type of "${t.title}" to ${type}`,
        status: t.status,
      }),
    );
  },

  setRelease(id: string, release: Release | null) {
    const name = release ?? "None";
    return changeTask(
      id,
      () => ({ release }),
      (t, who) => ({
        history: `${who} changed the release from ${t.release ?? "None"} to ${name}`,
        activity: `Changed the release of "${t.title}" to ${name}`,
        status: t.status,
      }),
    );
  },

  addComment(id: string, text: string) {
    return changeTask(
      id,
      (t) => ({ comments: [...t.comments, { by: state.viewer, at: "Just now", text }] }),
      (t, who) => ({
        history: `${who} added a comment`,
        activity: `Commented on "${t.title}"`,
        // A comment doesn't change the task, so "What happened today" shows no status for it.
        status: "",
      }),
    );
  },

  /** Only the person who wrote a comment can delete it. The history line leaves out the words. */
  deleteComment(id: string, index: number) {
    const task = state.tasks.find((t) => t.id === id);
    const comment = task?.comments[index];
    if (!comment || !canDeleteComment(comment, state.viewer)) return null;
    return changeTask(
      id,
      (t) => ({ comments: t.comments.filter((_, i) => i !== index) }),
      (t, who) => ({
        history: `${who} deleted a comment`,
        // Deleted comments aren't listed in "What happened today", only in the task's history.
        activity: null,
        status: t.status,
      }),
      // Undo puts the comment back in its place and keeps any comments added since.
      (current) => {
        const comments = [...current.comments];
        comments.splice(Math.min(index, comments.length), 0, comment);
        return { comments };
      },
    );
  },

  /** Reverse one change, and remove the lines it added to the history and "What happened today". */
  undo(ticket: UndoTicket) {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === ticket.taskId
          ? {
              ...t,
              ...ticket.revert(t),
              history: t.history.filter((line) => line.id !== ticket.historyId),
            }
          : t,
      ),
      activity: s.activity.filter((line) => line.id !== ticket.activityId),
    }));
  },
};

// ---------- Sorting new tasks ----------

/** The fields a manager picks for a new task: in its row, or in the "Add a task" form. */
export type NewTaskFields = NewTask["suggested"];

/**
 * What Undo needs after Add, Remove or "Add a task": the new task to put back in the list
 * (null for one written in the form), the task to take out of the plan (null after Remove),
 * and the line to take out of "What happened today".
 */
export type SortTicket = { newTask: NewTask | null; taskId: string | null; activityId: string };

/** A task in the plan, made from a new task or from the "Add a task" form. */
function planTask(
  id: string,
  from: Pick<Task, "title" | "source" | "sourceDetail" | "message">,
  fields: NewTaskFields,
  history: string,
): Task {
  return {
    id,
    ...from,
    ...fields,
    release: null,
    status: "Not started",
    statusFrom: null,
    support: false,
    snoozedUntil: null,
    waitingFor: null,
    blockedByTaskId: null,
    stuckSince: null,
    problem: null,
    outsideParty: null,
    nextStep: null,
    maybeDone: null,
    comments: [],
    history: [{ at: "Just now", text: history }],
  };
}

/** A task id not used yet. A new task keeps its own id unless the plan already has it. */
function freeId(tasks: Task[], wanted: string, stamp: string): string {
  return tasks.some((t) => t.id === wanted) ? `${wanted}-${stamp}` : wanted;
}

function activityLine(id: string, who: string, text: string, status: string): ActivityLine {
  return { id, at: "Just now", who, text, source: "WorkRadar", status };
}

/** Take some new tasks out of the list. `add` says whether they go into the plan or are not tasks. */
function sortNewTasks(ids: string[], add: boolean): SortTicket[] {
  const tickets: SortTicket[] = [];
  setState((s) => {
    const who = s.viewer;
    let tasks = s.tasks;
    const lines: ActivityLine[] = [];
    for (const id of ids) {
      const newTask = s.newTasks.find((n) => n.id === id);
      if (!newTask) continue;
      const stamp = `${Date.now()}-${nextId++}`;
      const activityId = `sort-${stamp}`;
      if (add) {
        const taskId = freeId(tasks, newTask.id, stamp);
        const task = planTask(
          taskId,
          newTask,
          newTask.suggested,
          `${who} added it to the plan. It came from ${newTask.sourceDetail}.`,
        );
        tasks = [...tasks, task];
        lines.push(
          activityLine(activityId, who, `Added "${newTask.title}" to the plan for ${task.owner}`, task.status),
        );
        tickets.push({ newTask, taskId, activityId });
      } else {
        // Removing isn't a change to any task, so "What happened today" shows no status for it.
        lines.push(activityLine(activityId, who, `Removed "${newTask.title}": not a task`, ""));
        tickets.push({ newTask, taskId: null, activityId });
      }
    }
    return {
      ...s,
      tasks,
      newTasks: s.newTasks.filter((n) => !ids.includes(n.id)),
      // Newest first, like the rest of "What happened today".
      activity: [...lines.reverse(), ...s.activity],
    };
  });
  return tickets;
}

export const newTaskActions = {
  /** Change the owner, due date, label or type in a row, before it is added. */
  change(id: string, patch: Partial<NewTaskFields>) {
    setState((s) => ({
      ...s,
      newTasks: s.newTasks.map((n) =>
        n.id === id ? { ...n, suggested: { ...n.suggested, ...patch } } : n,
      ),
    }));
  },

  /** "Add": move a new task into the plan. */
  add(id: string): SortTicket | null {
    return sortNewTasks([id], true)[0] ?? null;
  },

  /** "X": remove a new task as not a task. */
  remove(id: string): SortTicket | null {
    return sortNewTasks([id], false)[0] ?? null;
  },

  /** "Add all": move every new task still in the list into the plan. */
  addAll(): SortTicket[] {
    return sortNewTasks(
      state.newTasks.map((n) => n.id),
      true,
    );
  },

  /** "Add a task": a task written in WorkRadar goes straight into the plan. */
  create(title: string, fields: NewTaskFields): SortTicket {
    const stamp = `${Date.now()}-${nextId++}`;
    const activityId = `sort-${stamp}`;
    const who = state.viewer;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "task";
    const taskId = freeId(state.tasks, slug, stamp);
    setState((s) => ({
      ...s,
      tasks: [
        ...s.tasks,
        planTask(
          taskId,
          { title, source: "WorkRadar", sourceDetail: `WorkRadar, added by ${who}`, message: "" },
          fields,
          `${who} added it in WorkRadar`,
        ),
      ],
      activity: [
        activityLine(activityId, who, `Added "${title}" to the plan for ${fields.owner}`, "Not started"),
        ...s.activity,
      ],
    }));
    return { newTask: null, taskId, activityId };
  },

  /**
   * Undo Add, Remove or "Add a task": take the task out of the plan, put the new task back
   * in the list at `position`, and take the line out of "What happened today".
   */
  undo(ticket: SortTicket, position = 0) {
    setState((s) => {
      const newTasks = s.newTasks.filter((n) => n.id !== ticket.newTask?.id);
      if (ticket.newTask) newTasks.splice(Math.min(position, newTasks.length), 0, ticket.newTask);
      return {
        ...s,
        tasks: ticket.taskId ? s.tasks.filter((t) => t.id !== ticket.taskId) : s.tasks,
        newTasks,
        activity: s.activity.filter((line) => line.id !== ticket.activityId),
      };
    });
  },
};

// ---------- Close the day ----------

/** The reason and new date chosen for one task in "Not done". */
export type CloseChoice = { reason: Reason; newDue: string };

export const closeDayActions = {
  /**
   * "Save and close": save each missed task with its reason and the date it was first due,
   * move it to its new date, and save the tasks done today. A day can be closed once.
   * Tasks without a choice get the reason from their status and tomorrow's date.
   */
  close(choices: Record<string, CloseChoice>) {
    setState((s) => {
      if (isDayClosed(s.closedDay)) return s;
      const who = s.viewer;
      const notDone = notDoneToday(s.tasks);
      const stamp = `${Date.now()}-${nextId++}`;
      const missed: MissedTask[] = notDone.map((t) => ({
        taskId: t.id,
        title: t.title,
        owner: t.owner,
        reason: choices[t.id]?.reason ?? suggestedReason(s.tasks, t),
        firstDue: t.firstDue ?? t.due,
        newDue: choices[t.id]?.newDue ?? CLOSE_NEW_DATE,
      }));
      const closedDay: ClosedDay = {
        day: TODAY,
        done: doneToday(s.tasks).map((t) => ({ taskId: t.id, title: t.title, owner: t.owner })),
        missed,
        cause: lateCauseText(s.tasks, notDone),
      };

      const tasks = s.tasks.map((t) => {
        const m = missed.find((item) => item.taskId === t.id);
        if (!m) return t;
        return {
          ...t,
          due: m.newDue,
          firstDue: m.firstDue,
          history: [
            {
              id: `history-close-${stamp}`,
              at: "Just now",
              text: `${who} closed the day: missed because "${m.reason}", moved from ${formatDay(t.due)} to ${formatDay(m.newDue)}`,
            },
            ...t.history,
          ],
        };
      });

      // Newest first, like the rest of "What happened today".
      const lines: ActivityLine[] = [
        activityLine(`close-${stamp}`, who, `Closed the day: ${closedResultText(closedDay).replace(/\.$/, "")}`, ""),
        ...notDone.map((t, index) =>
          activityLine(
            `close-${stamp}-${index}`,
            who,
            `Missed "${t.title}": ${missed[index].reason}. Moved to ${formatDay(missed[index].newDue)}`,
            t.status,
          ),
        ),
      ];

      return { ...s, tasks, closedDay, activity: [...lines, ...s.activity] };
    });
  },
};

// ---------- Other changes ----------

export const actions = {
  /** Swap between Neha (manager) and Ravi (member). */
  switchViewer() {
    setState((s) => ({ ...s, viewer: s.viewer === "Neha" ? "Ravi" : "Neha" }));
  },
  /** Put all sample data back as it was, but keep the current person. */
  resetData() {
    // Fresh data has no saved summary (it is cleared here), so a fresh one is written.
    // An answer still on its way for the old data is thrown away.
    resets++;
    setState((s) => ({ ...freshState(), viewer: s.viewer }));
    void writeSummary();
  },
  /** Footer link "Show an empty screen": as if every new task had been sorted. Reset brings them back. */
  showEmpty() {
    setState((s) => ({ ...s, newTasks: [] }));
  },
  /** Footer link "Show an error": Slack is down and the summary didn't load. */
  showError() {
    setState((s) => ({ ...s, demo: { slackDown: true, summaryFailed: true } }));
  },
  /** "Try again" on one of the error banners removes that banner. */
  tryAgain(which: keyof State["demo"]) {
    setState((s) => ({ ...s, demo: { ...s.demo, [which]: false } }));
  },
};

// ---------- The AI summary ----------

/** True while the AI is writing. Not saved: a reload starts fresh. */
let writing = false;
const writingListeners = new Set<() => void>();

function setWriting(value: boolean) {
  writing = value;
  writingListeners.forEach((listener) => listener());
}

/** "4:40 pm", the time the summary was written. Only a label, never used to decide what is due. */
function timeNow(): string {
  const now = new Date();
  const hour = now.getHours() % 12 || 12;
  const minute = String(now.getMinutes()).padStart(2, "0");
  return `${hour}:${minute} ${now.getHours() < 12 ? "am" : "pm"}`;
}

/** Goes up on every "Reset the data", so an answer written for the old data is never saved. */
let resets = 0;

/**
 * Ask the server for an AI summary. Anything wrong means the basic summary is shown.
 * Only called the first time, on "Write it again" and after "Reset the data",
 * never just because tasks changed.
 */
async function writeSummary() {
  if (writing) return;
  setWriting(true);
  const startedAt = resets;
  const facts = summaryFacts(state.tasks, state.newTasks);
  let lines: string[] | null = null;
  try {
    const response = await fetch("/api/summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ facts }),
      // The server gives up after 10 seconds. This waits a little longer, just in case.
      signal: AbortSignal.timeout(12_000),
    });
    const data = (await response.json()) as { lines?: unknown };
    if (
      Array.isArray(data.lines) &&
      data.lines.length === 3 &&
      data.lines.every((line) => typeof line === "string")
    ) {
      lines = data.lines;
    }
  } catch {
    // No answer: the basic summary is shown.
  }
  setWriting(false);
  // The data was reset while the AI was writing: write again for the fresh data instead.
  if (startedAt !== resets) {
    void writeSummary();
    return;
  }
  setState((s) => ({
    ...s,
    summary: lines
      ? { kind: "ai", lines, at: timeNow(), basedOn: factsKey(facts) }
      : { kind: "basic" },
  }));
}

export const summaryActions = {
  /** Write the summary only if it has never been written. Call after the page has opened. */
  writeIfMissing() {
    loadSaved();
    if (state.summary === null) void writeSummary();
  },
  /** "Write it again": always ask the AI for a new one. */
  writeAgain() {
    void writeSummary();
  },
};

/** True while the AI is writing the summary. */
export function useSummaryWriting(): boolean {
  return useSyncExternalStore(
    (listener) => {
      writingListeners.add(listener);
      return () => {
        writingListeners.delete(listener);
      };
    },
    () => writing,
    () => false,
  );
}

/** Use in any client component: `const state = useStore();` */
export function useStore(): State {
  // React shows the server's data first, then the saved browser data,
  // so the server and the browser never disagree.
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
