"use client";

import { useSyncExternalStore } from "react";

// Remembers the last screen opened before a task's details, so the back link and the menu
// can point to it. Kept only while the tab is open: after a reload there is no previous screen.

/** The back link's words for each screen a task can be opened from. */
const BACK_TEXT: Record<string, string> = {
  "/": "Back to Today",
  "/summary": "Back to the summary",
  "/new": "Back to new tasks",
  "/feed": "Back to priority feed",
  "/plan": "Back to plan",
  "/close": "Back to close the day",
  "/progress": "Back to progress",
  "/search": "Back to search",
  "/my-tasks": "Back to my tasks",
};

let cameFrom: string | null = null;
const listeners = new Set<() => void>();

/** Call on every screen that isn't a task's details. Task-to-task links keep the first screen. */
export function rememberScreen(pathname: string) {
  if (pathname.startsWith("/task/") || !(pathname in BACK_TEXT) || cameFrom === pathname) return;
  cameFrom = pathname;
  listeners.forEach((listener) => listener());
}

/** The screen opened before this one, or `null` when there was none. */
export function useCameFrom(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => cameFrom,
    () => null,
  );
}

/** Where the back link on task details goes, and what it says. */
export function backLink(from: string | null, fallback: string): { href: string; text: string } {
  const href = from ?? fallback;
  return { href, text: BACK_TEXT[href] ?? BACK_TEXT[fallback] };
}
