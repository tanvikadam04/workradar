"use client";

// The one shared store. Every screen reads from here, so a change on one
// screen shows on all of them. It is saved in the browser's localStorage.

import { useSyncExternalStore } from "react";
import tasksData from "@/data/tasks.json";
import newTasksData from "@/data/new-tasks.json";
import peopleData from "@/data/people.json";
import activityData from "@/data/activity.json";
import type { ActivityLine, NewTask, Person, Task } from "@/lib/rules";

export type Viewer = "Neha" | "Ravi";

export type State = {
  tasks: Task[];
  newTasks: NewTask[];
  activity: ActivityLine[];
  /** Who is using the app: Neha (manager) or Ravi (member). */
  viewer: Viewer;
  /** Demo switches from the footer. */
  demo: { empty: boolean; error: boolean };
};

export const PEOPLE = peopleData as Person[];

const STORAGE_KEY = "workradar-v1";

function freshState(): State {
  // structuredClone gives each reset its own copy, so the sample data is never changed.
  return structuredClone({
    tasks: tasksData as Task[],
    newTasks: newTasksData as NewTask[],
    activity: activityData as ActivityLine[],
    viewer: "Neha",
    demo: { empty: false, error: false },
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
    if (saved) state = { ...freshState(), ...(JSON.parse(saved) as Partial<State>) };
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

// ---------- Changes ----------

export const actions = {
  /** Swap between Neha (manager) and Ravi (member). */
  switchViewer() {
    setState((s) => ({ ...s, viewer: s.viewer === "Neha" ? "Ravi" : "Neha" }));
  },
  /** Put all sample data back as it was, but keep the current person. */
  resetData() {
    setState((s) => ({ ...freshState(), viewer: s.viewer }));
  },
  /** Footer link "Show an empty screen". */
  showEmpty() {
    setState((s) => ({ ...s, demo: { ...s.demo, empty: true } }));
  },
  /** Footer link "Show an error". */
  showError() {
    setState((s) => ({ ...s, demo: { ...s.demo, error: true } }));
  },
  /** "Try again" on the error banners. */
  clearError() {
    setState((s) => ({ ...s, demo: { ...s.demo, error: false } }));
  },
};

/** Use in any client component: `const state = useStore();` */
export function useStore(): State {
  // React shows the server's data first, then the saved browser data,
  // so the server and the browser never disagree.
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
