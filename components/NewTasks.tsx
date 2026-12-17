"use client";

import Link from "next/link";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { SYNC } from "@/lib/store";

/**
 * The New tasks screen. Its list of tasks is built in a later step,
 * so for now it always shows the "No new tasks" empty state.
 */
export default function NewTasks() {
  return (
    <>
      <PageTitle>New tasks</PageTitle>
      <p className="-mt-5 text-quiet">Last checked at {SYNC.lastChecked}</p>
      <NoNewTasks />
    </>
  );
}

/** Shown when every new task has been sorted, or from the footer link "Show an empty screen". */
function NoNewTasks() {
  const [note, setNote] = useState("");

  return (
    <section
      aria-labelledby="empty-heading"
      className="mt-8 flex flex-col items-center rounded-card border border-line bg-card px-5 py-16 text-center"
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-done text-done-ink"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2 id="empty-heading" className="mt-4 font-heading text-2xl font-bold">
        No new tasks
      </h2>
      <p className="mt-2">New tasks from Slack, Jira, GitHub and email will show up here.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => setNote("Adding a task isn't ready yet.")}
          className="min-h-11 rounded-field border-2 border-field bg-card px-5 font-semibold hover:border-brand"
        >
          Add a task
        </button>
        <Link
          href="/plan"
          className="inline-flex min-h-11 items-center rounded-field bg-brand px-5 font-semibold text-white hover:bg-ink"
        >
          See the plan
        </Link>
      </div>
      <p role="status" className="mt-3 min-h-6 text-sm text-quiet">
        {note}
      </p>
    </section>
  );
}
