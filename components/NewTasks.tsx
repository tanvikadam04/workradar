"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AddTaskForm from "@/components/AddTaskForm";
import Avatar from "@/components/Avatar";
import PageTitle from "@/components/PageTitle";
import { LabelPill } from "@/components/Pills";
import DatePicker from "@/components/pickers/DatePicker";
import LabelPicker from "@/components/pickers/LabelPicker";
import OwnerPicker from "@/components/pickers/OwnerPicker";
import TypePicker from "@/components/pickers/TypePicker";
import {
  addedAllText,
  countNewToSort,
  formatDay,
  newTaskRows,
  positionToSort,
  toSortText,
  type NewTask,
} from "@/lib/rules";
import {
  newTaskActions,
  SYNC,
  useStore,
  type NewTaskFields,
  type SortTicket,
} from "@/lib/store";

/** A row just added or removed. It stays in place with Undo until the user leaves the screen. */
type Recent = { item: NewTask; row: number; ticket: SortTicket; message: string };

/** A task just written with "Add a task", with Undo. */
type Created = { ticket: SortTicket; title: string; text: string };

const BUTTON = "min-h-11 rounded-field px-5 font-semibold whitespace-nowrap";
const MAIN_BUTTON = `${BUTTON} bg-brand text-white hover:bg-ink`;
const OUTLINE_BUTTON = `${BUTTON} border-2 border-field bg-card hover:border-brand`;
const UNDO_BUTTON = `${BUTTON} border-2 border-brand bg-card text-brand`;

export default function NewTasks() {
  const state = useStore();
  const [allRecent, setRecent] = useState<Record<string, Recent>>({});
  // The rows added together with "Add all" that can still be undone together.
  const [batch, setBatch] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // "Reset the data" puts sorted tasks back in the list. Their Undo rows are then gone.
  const recent = withoutReturned(allRecent, state.newTasks);

  // After a change, move the keyboard to the button that replaced the one pressed.
  const focusIds = useRef<string[]>([]);
  useEffect(() => {
    const id = focusIds.current.find((i) => document.getElementById(i));
    if (id) document.getElementById(id)?.focus();
    focusIds.current = [];
  });
  /** Focus the first of these that is on the screen after the next draw. */
  function focusNext(...ids: string[]) {
    focusIds.current = ids;
  }

  const toSort = countNewToSort(state.newTasks);
  const rows = newTaskRows(state.newTasks, Object.values(recent));
  const rowIds = rows.map((n) => n.id);
  const undoAllIds = batch.filter((id) => recent[id]);

  function remember(tickets: SortTicket[], message: (n: NewTask) => string) {
    const added: Record<string, Recent> = {};
    for (const ticket of tickets) {
      if (!ticket.newTask) continue;
      const item = ticket.newTask;
      added[item.id] = { item, row: rowIds.indexOf(item.id), ticket, message: message(item) };
    }
    setRecent((r) => ({ ...r, ...added }));
  }

  function add(n: NewTask) {
    const ticket = newTaskActions.add(n.id);
    if (!ticket) return;
    remember([ticket], () => "Added to the plan.");
    setAnnouncement(`${n.title}: added to the plan for ${n.suggested.owner}.`);
    focusNext(`undo-${n.id}`);
  }

  function remove(n: NewTask) {
    const ticket = newTaskActions.remove(n.id);
    if (!ticket) return;
    remember([ticket], () => "Removed. Not a task.");
    setAnnouncement(`${n.title}: removed, not a task.`);
    focusNext(`undo-${n.id}`);
  }

  function addAll() {
    const tickets = newTaskActions.addAll();
    if (tickets.length === 0) return;
    remember(tickets, () => "Added to the plan.");
    setBatch(tickets.flatMap((t) => (t.newTask ? [t.newTask.id] : [])));
    setAnnouncement(addedAllText(tickets.length));
    focusNext("undo-all");
  }

  /** Undo some rows, top row first, so each one goes back to its own place in the list. */
  function undoRows(ids: string[]) {
    let stillRecent = Object.keys(recent);
    for (const id of [...ids].sort((a, b) => recent[a].row - recent[b].row)) {
      newTaskActions.undo(recent[id].ticket, positionToSort(rowIds, stillRecent, id));
      stillRecent = stillRecent.filter((r) => r !== id);
    }
    setRecent((r) => Object.fromEntries(Object.entries(r).filter(([id]) => !ids.includes(id))));
    setBatch((b) => b.filter((id) => !ids.includes(id)));
  }

  function undo(n: NewTask) {
    if (!recent[n.id]) return;
    undoRows([n.id]);
    setAnnouncement(`${n.title}: change undone. It is back in the list to sort.`);
    focusNext(`add-${n.id}`);
  }

  function undoAll() {
    if (undoAllIds.length === 0) return;
    undoRows(undoAllIds);
    setAnnouncement(`Undone. ${toSortText([...state.newTasks, ...undoAllIds.map((id) => recent[id].item)])}.`);
    focusNext("add-all");
  }

  function openForm() {
    setFormOpen(true);
    setCreated(null);
  }

  function closeForm() {
    setFormOpen(false);
    focusNext("add-a-task", "add-a-task-empty");
  }

  function onCreated(ticket: SortTicket, title: string, fields: NewTaskFields) {
    const text = `Added "${title}" for ${fields.owner}, due ${formatDay(fields.due)}.`;
    setFormOpen(false);
    setCreated({ ticket, title, text });
    setAnnouncement(text);
    focusNext("undo-created");
  }

  function undoCreated() {
    if (!created) return;
    newTaskActions.undo(created.ticket);
    setAnnouncement(`"${created.title}" is no longer in the plan.`);
    setCreated(null);
    focusNext("add-a-task", "add-a-task-empty");
  }

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <PageTitle>New tasks</PageTitle>
          <p className="-mt-5 text-quiet">
            {toSort > 0
              ? "Found in your tools, with the details filled in. Check each one and add it."
              : `Last checked at ${SYNC.lastChecked}`}
          </p>
        </div>

        {toSort > 0 && (
          <div className="flex flex-wrap gap-3">
            <button
              id="add-a-task"
              type="button"
              onClick={openForm}
              aria-expanded={formOpen}
              aria-controls="add-task-form"
              className={OUTLINE_BUTTON}
            >
              Add a task
            </button>
            <button id="add-all" type="button" onClick={addAll} className={MAIN_BUTTON}>
              Add all
            </button>
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {undoAllIds.length > 0 && (
        <Note>
          <span className="font-semibold">{addedAllText(undoAllIds.length)}</span>
          <button id="undo-all" type="button" onClick={undoAll} className={UNDO_BUTTON}>
            Undo all
          </button>
        </Note>
      )}

      {created && (
        <Note>
          <span className="font-semibold">{created.text}</span>
          <button id="undo-created" type="button" onClick={undoCreated} className={UNDO_BUTTON}>
            Undo
          </button>
          {created.ticket.taskId && (
            <Link
              href={`/task/${created.ticket.taskId}`}
              className="inline-flex min-h-11 items-center text-brand underline underline-offset-2 hover:text-ink"
            >
              Open the task
            </Link>
          )}
        </Note>
      )}

      {formOpen && (
        <div id="add-task-form">
          <AddTaskForm onAdded={onCreated} onCancel={closeForm} />
        </div>
      )}

      {rows.length > 0 && (
        <section
          aria-label="New tasks to sort"
          className="mt-8 rounded-card border border-line bg-card"
        >
          <table className="w-full border-separate border-spacing-0 max-xl:block">
            <thead className="bg-headrow max-xl:hidden">
              <tr>
                <Head className="rounded-tl-card pl-6">Task</Head>
                <Head className="w-[150px]">Owner</Head>
                <Head className="w-[170px]">Due date</Head>
                <Head className="w-[160px]">Label</Head>
                <Head className="w-[180px]">Type</Head>
                <Head className="w-[150px] rounded-tr-card pr-6">
                  <span className="sr-only">Actions, </span>
                  {toSortText(state.newTasks)}
                </Head>
              </tr>
            </thead>
            <tbody className="max-xl:block">
              {rows.map((n) => (
                <Row
                  key={n.id}
                  task={n}
                  recent={recent[n.id]}
                  onAdd={() => add(n)}
                  onRemove={() => remove(n)}
                  onUndo={() => undo(n)}
                />
              ))}
            </tbody>
          </table>
          {/* On a phone the table header is hidden, so the count shows here. */}
          <p className="border-t border-line px-5 py-3 text-sm text-quiet xl:hidden">
            {toSortText(state.newTasks)}
          </p>
        </section>
      )}

      {toSort === 0 && <NoNewTasks onAddTask={openForm} formOpen={formOpen} />}
    </>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 rounded-card border border-line bg-card px-5 py-3">
      {children}
    </div>
  );
}

function Head({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={`px-3 py-3 text-left text-sm font-semibold text-quiet ${className}`}
    >
      {children}
    </th>
  );
}

function KindTag({ kind }: { kind: NewTask["kind"] }) {
  const look = kind === "Promise" ? "bg-warn text-ink" : "bg-canwait text-canwait-ink";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap ${look}`}
    >
      {kind}
    </span>
  );
}

/** One new task. On a computer, a table row. On a phone, a small card. */
function Row({
  task,
  recent,
  onAdd,
  onRemove,
  onUndo,
}: {
  task: NewTask;
  recent?: Recent;
  onAdd: () => void;
  onRemove: () => void;
  onUndo: () => void;
}) {
  const fields = task.suggested;
  const change = (patch: Partial<NewTaskFields>) => newTaskActions.change(task.id, patch);
  // On a computer the line between rows is drawn on each cell, so the header keeps its round corners.
  const cell = "px-3 py-4 align-middle xl:border-t xl:border-line max-xl:p-0";
  const phoneLabel = "mb-1 block text-sm font-semibold text-quiet xl:hidden";
  const plain = "flex min-h-11 items-center gap-2";
  const name = `"${task.title}"`;

  return (
    <tr
      className={`max-xl:grid max-xl:border-t max-xl:border-line max-xl:first:border-t-0 max-xl:grid-cols-2 max-xl:gap-3 max-xl:px-5 max-xl:py-4 ${
        recent ? "bg-page/60" : ""
      }`}
    >
      <td className={`${cell} pl-6 max-xl:col-span-2 max-xl:pl-0`}>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`text-[17px] font-semibold ${recent ? "text-quiet" : ""}`}>
            {task.title}
          </span>
          <KindTag kind={task.kind} />
        </p>
        <p className="mt-0.5">&ldquo;{task.message}&rdquo;</p>
        <p className="text-sm text-quiet">{task.sourceDetail}</p>
      </td>

      <td className={cell}>
        <span className={phoneLabel}>Owner</span>
        {recent ? (
          <span className={plain}>
            <Avatar name={fields.owner} />
            {fields.owner}
          </span>
        ) : (
          <OwnerPicker
            label={`Owner of ${name}`}
            value={fields.owner}
            onChange={(owner) => change({ owner })}
          />
        )}
      </td>

      <td className={cell}>
        <span className={phoneLabel}>Due date</span>
        {recent ? (
          <span className={plain}>{formatDay(fields.due)}</span>
        ) : (
          <DatePicker
            label={`Due date of ${name}`}
            value={fields.due}
            owner={fields.owner}
            align="end-on-phone"
            onChange={(due) => change({ due })}
          />
        )}
      </td>

      <td className={cell}>
        <span className={phoneLabel}>Label</span>
        {recent ? (
          <span className={plain}>
            <LabelPill label={fields.label} />
          </span>
        ) : (
          <LabelPicker
            label={`Label of ${name}`}
            value={fields.label}
            onChange={(label) => change({ label })}
          />
        )}
      </td>

      <td className={cell}>
        <span className={phoneLabel}>Type</span>
        {recent ? (
          <span className={plain}>{fields.type}</span>
        ) : (
          <TypePicker
            label={`Type of ${name}`}
            value={fields.type}
            align="end"
            onChange={(type) => change({ type })}
          />
        )}
      </td>

      <td className={`${cell} pr-6 max-xl:col-span-2 max-xl:pr-0`}>
        {recent ? (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-semibold">{recent.message}</span>
            <button
              id={`undo-${task.id}`}
              type="button"
              onClick={onUndo}
              aria-label={`Undo for ${name}`}
              className={UNDO_BUTTON}
            >
              Undo
            </button>
            {recent.ticket.taskId && (
              <Link
                href={`/task/${recent.ticket.taskId}`}
                aria-label={`Open the task ${name}`}
                className="inline-flex min-h-11 items-center text-brand underline underline-offset-2 hover:text-ink"
              >
                Open the task
              </Link>
            )}
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <button
              id={`add-${task.id}`}
              type="button"
              onClick={onAdd}
              aria-label={`Add ${name} to the plan`}
              className={MAIN_BUTTON}
            >
              Add
            </button>
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${name}: not a task`}
              title="Not a task"
              className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-field px-2 text-quiet hover:bg-page hover:text-ink"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
              {/* Words on a phone, where there is room; the X alone on a computer, like the picture. */}
              <span aria-hidden="true" className="font-semibold xl:hidden">
                Not a task
              </span>
            </button>
          </span>
        )}
      </td>
    </tr>
  );
}

/** Shown when every new task has been sorted, or from the footer link "Show an empty screen". */
function NoNewTasks({ onAddTask, formOpen }: { onAddTask: () => void; formOpen: boolean }) {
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
          id="add-a-task-empty"
          type="button"
          onClick={onAddTask}
          aria-expanded={formOpen}
          aria-controls="add-task-form"
          className={OUTLINE_BUTTON}
        >
          Add a task
        </button>
        <Link
          href="/feed"
          className="inline-flex min-h-11 items-center rounded-field bg-brand px-5 font-semibold text-white hover:bg-ink"
        >
          See the priority feed
        </Link>
      </div>
    </section>
  );
}

/** Rows just sorted, minus any that are back in the list to sort (after "Reset the data"). */
function withoutReturned(recent: Record<string, Recent>, toSort: NewTask[]): Record<string, Recent> {
  return Object.fromEntries(
    Object.entries(recent).filter(([id]) => !toSort.some((n) => n.id === id)),
  );
}
