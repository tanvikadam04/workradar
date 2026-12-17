"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import Conversation, { commentBoxId } from "@/components/Conversation";
import OpenInTool from "@/components/OpenInTool";
import PageTitle from "@/components/PageTitle";
import { LabelPill, StatusPill } from "@/components/Pills";
import DatePicker from "@/components/pickers/DatePicker";
import OwnerPicker from "@/components/pickers/OwnerPicker";
import {
  countComments,
  countOpen,
  feedGroups,
  formatDay,
  LABEL_INFO,
  snoozedTasks,
  statusSourceText,
  TOMORROW,
  toolOf,
  TOOLS,
  typeAndRelease,
  type Task,
  type ToolFilter,
} from "@/lib/rules";
import { taskActions, useStore, type UndoTicket } from "@/lib/store";

/** A task just marked done or snoozed. Its row stays in place with Undo until the user leaves. */
type Recent = { message: string; ticket: UndoTicket };

const FILTERS: { value: ToolFilter; label: string }[] = [
  { value: "All", label: "All tools" },
  ...TOOLS.map((tool) => ({ value: tool, label: tool })),
];

export default function PriorityFeed() {
  const state = useStore();
  const [tool, setTool] = useState<ToolFilter>("All");
  const [recent, setRecent] = useState<Record<string, Recent>>({});
  const [announcement, setAnnouncement] = useState("");
  // Tasks whose conversation is open under their row.
  const [openComments, setOpenComments] = useState<string[]>([]);
  // After a change, move the keyboard to the button that replaced the one pressed.
  const focusId = useRef<string | null>(null);

  useEffect(() => {
    if (!focusId.current) return;
    document.getElementById(focusId.current)?.focus();
    focusId.current = null;
  });

  function setFocusId(id: string) {
    focusId.current = id;
  }

  const recentIds = Object.keys(recent);
  const groups = feedGroups(state.tasks, tool, recentIds);
  const snoozed = snoozedTasks(state.tasks, tool, recentIds);
  const openCount = countOpen(state.tasks, tool);

  function remember(task: Task, ticket: UndoTicket | null, message: string) {
    if (!ticket) return;
    setRecent((r) => ({ ...r, [task.id]: { message, ticket } }));
    setAnnouncement(`${task.title}: ${message}`);
    setFocusId(`undo-${task.id}`);
  }

  function markDone(task: Task) {
    remember(task, taskActions.markDone(task.id), "Marked done.");
  }

  function snooze(task: Task) {
    remember(task, taskActions.snooze(task.id), `Snoozed until ${formatDay(TOMORROW)}.`);
  }

  function undo(task: Task) {
    const item = recent[task.id];
    if (!item) return;
    taskActions.undo(item.ticket);
    setRecent((r) => {
      const rest = { ...r };
      delete rest[task.id];
      return rest;
    });
    setAnnouncement(`${task.title}: change undone.`);
    setFocusId(`done-${task.id}`);
  }

  function bringBack(task: Task) {
    taskActions.bringBack(task.id);
    setAnnouncement(`${task.title} is back in the ${task.label} group.`);
    setFocusId(`done-${task.id}`);
  }

  function toggleComments(task: Task) {
    setOpenComments((ids) =>
      ids.includes(task.id) ? ids.filter((id) => id !== task.id) : [...ids, task.id],
    );
  }

  /** "Add a comment" beside Undo: open the conversation and move the keyboard into its box. */
  function addComment(task: Task) {
    setOpenComments((ids) => (ids.includes(task.id) ? ids : [...ids, task.id]));
    setFocusId(commentBoxId(task.id));
  }

  const toolName = tool === "All" ? "" : ` from ${tool}`;

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <PageTitle>Priority feed</PageTitle>
          <p className="-mt-5 text-quiet">
            {openCount} open {openCount === 1 ? "task" : "tasks"}
            {toolName}, most pressing first
          </p>
        </div>

        <div role="group" aria-label="Show tasks from" className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const chosen = tool === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={chosen}
                onClick={() => setTool(filter.value)}
                className={`min-h-11 rounded-field bg-card px-4 font-semibold ${
                  chosen ? "border-2 border-brand text-brand" : "border border-field hover:border-brand"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div className="mt-8 flex flex-col gap-7">
        {groups.map((group) => (
          <section
            key={group.label}
            aria-labelledby={`group-${group.label}`}
            className="rounded-card border border-line bg-card"
          >
            <GroupHeader
              id={`group-${group.label}`}
              title={<LabelPill label={group.label} size="large" />}
              meaning={LABEL_INFO[group.label].meaning}
              count={`${group.open} open`}
            />
            {group.tasks.length === 0 ? (
              <p className="border-t border-line px-6 py-5 text-quiet">
                No open tasks{toolName} here.
              </p>
            ) : (
              <TaskTable>
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    viewer={state.viewer}
                    recent={recent[task.id]}
                    onDone={() => markDone(task)}
                    onSnooze={() => snooze(task)}
                    onUndo={() => undo(task)}
                    onAddComment={() => addComment(task)}
                    commentsOpen={openComments.includes(task.id)}
                    onToggleComments={() => toggleComments(task)}
                  />
                ))}
              </TaskTable>
            )}
          </section>
        ))}

        {snoozed.length > 0 && (
          <section aria-labelledby="group-snoozed" className="rounded-card border border-line bg-card">
            <GroupHeader
              id="group-snoozed"
              title={
                <span className="inline-flex items-center rounded-full border border-field px-3.5 py-1 text-lg font-bold text-quiet">
                  Snoozed
                </span>
              }
              meaning="Hidden from the lists until they come back"
              count={`${snoozed.length} snoozed`}
            />
            <TaskTable>
              {snoozed.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  viewer={state.viewer}
                  onBringBack={() => bringBack(task)}
                  commentsOpen={openComments.includes(task.id)}
                  onToggleComments={() => toggleComments(task)}
                />
              ))}
            </TaskTable>
          </section>
        )}
      </div>
    </>
  );
}

function GroupHeader({
  id,
  title,
  meaning,
  count,
}: {
  id: string;
  title: React.ReactNode;
  meaning: string;
  count: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 lg:px-6">
      <h2 id={id} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {title}
        <span className="text-base font-normal">{meaning}</span>
      </h2>
      <p className="ml-auto text-sm text-quiet">{count}</p>
    </div>
  );
}

/** On a computer, a table. On a phone, each row becomes a small card. */
function TaskTable({ children }: { children: React.ReactNode }) {
  const head = "px-3 py-3 text-left text-sm font-semibold text-quiet";
  return (
    <table className="w-full border-collapse max-lg:block">
      <thead className="bg-headrow max-lg:hidden">
        <tr className="border-t border-line">
          <th scope="col" className={`${head} pl-6`}>
            Task
          </th>
          <th scope="col" className={`${head} w-[160px]`}>
            Owner
          </th>
          <th scope="col" className={`${head} w-[180px]`}>
            Due date
          </th>
          <th scope="col" className={`${head} w-[170px]`}>
            Status
          </th>
          <th scope="col" className={`${head} w-[240px] pr-6`}>
            Actions
          </th>
        </tr>
      </thead>
      <tbody className="max-lg:block">{children}</tbody>
    </table>
  );
}

function TaskRow({
  task,
  viewer,
  recent,
  onDone,
  onSnooze,
  onUndo,
  onBringBack,
  onAddComment,
  commentsOpen,
  onToggleComments,
}: {
  task: Task;
  viewer: string;
  recent?: Recent;
  onDone?: () => void;
  onSnooze?: () => void;
  onUndo?: () => void;
  onBringBack?: () => void;
  onAddComment?: () => void;
  commentsOpen: boolean;
  onToggleComments: () => void;
}) {
  // Rows that were just changed, or are snoozed, show owner and date as plain text.
  const editable = !recent && !onBringBack;
  const cell = "px-3 py-3 align-middle max-lg:p-0";
  const phoneLabel = "mb-1 block text-sm font-semibold text-quiet lg:hidden";
  const button =
    "min-h-11 rounded-field border bg-card px-3.5 font-semibold whitespace-nowrap";
  const commentCount = countComments(task);
  const tool = toolOf(task);
  const conversationId = `conversation-${task.id}`;

  return (
    <>
    <tr
      className={`border-t border-line max-lg:grid max-lg:grid-cols-2 max-lg:gap-3 max-lg:px-5 max-lg:py-4 ${
        recent ? "bg-page/60" : ""
      }`}
    >
      <td className={`${cell} pl-6 max-lg:col-span-2 max-lg:pl-0`}>
        <p className={`font-semibold ${recent ? "text-quiet" : ""}`}>
          <Link
            href={`/task/${task.id}`}
            className="underline-offset-2 hover:text-brand hover:underline focus-visible:underline"
          >
            {task.title}
          </Link>
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-quiet">
          <span>{typeAndRelease(task)}</span>
          {tool && <OpenInTool tool={tool} />}
          <button
            type="button"
            onClick={onToggleComments}
            aria-expanded={commentsOpen}
            aria-controls={conversationId}
            aria-label={`Comments on "${task.title}": ${commentCount}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-brand underline underline-offset-2 hover:text-ink"
          >
            Comments
            <span className="rounded-full bg-page px-2 py-0.5 text-xs font-semibold text-ink no-underline">
              {commentCount}
            </span>
          </button>
        </p>
      </td>

      <td className={cell}>
        <span className={phoneLabel}>Owner</span>
        {editable ? (
          <OwnerPicker
            label={`Owner of "${task.title}"`}
            value={task.owner}
            onChange={(owner) => taskActions.setOwner(task.id, owner)}
          />
        ) : (
          <span className="flex min-h-11 items-center gap-2">
            <Avatar name={task.owner} />
            {task.owner}
          </span>
        )}
      </td>

      <td className={cell}>
        <span className={phoneLabel}>Due date</span>
        {editable ? (
          <DatePicker
            label={`Due date of "${task.title}"`}
            value={task.due}
            owner={task.owner}
            align="end-on-phone"
            onChange={(due) => taskActions.setDue(task.id, due)}
          />
        ) : (
          <span className="flex min-h-11 items-center">{formatDay(task.due)}</span>
        )}
      </td>

      <td className={`${cell} max-lg:col-span-2`}>
        <span className={phoneLabel}>Status</span>
        <span className="flex flex-col items-start gap-0.5">
          <StatusPill status={task.status} />
          <span className="text-sm text-quiet">
            {onBringBack ? `back on ${formatDay(task.snoozedUntil ?? TOMORROW)}` : statusSourceText(task, viewer)}
          </span>
        </span>
      </td>

      <td className={`${cell} pr-6 max-lg:col-span-2 max-lg:pr-0`}>
        {recent ? (
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-semibold">{recent.message}</span>
            <button
              id={`undo-${task.id}`}
              type="button"
              onClick={onUndo}
              aria-label={`Undo for "${task.title}"`}
              className={`${button} border-brand text-brand`}
            >
              Undo
            </button>
            <button
              type="button"
              onClick={onAddComment}
              aria-label={`Add a comment to "${task.title}"`}
              className={`${button} border-field hover:border-brand`}
            >
              Add a comment
            </button>
          </span>
        ) : onBringBack ? (
          <button
            type="button"
            onClick={onBringBack}
            aria-label={`Bring back "${task.title}"`}
            className={`${button} border-brand text-brand`}
          >
            Bring back
          </button>
        ) : (
          <span className="flex flex-wrap gap-3">
            <button
              id={`done-${task.id}`}
              type="button"
              onClick={onDone}
              aria-label={`Mark "${task.title}" done`}
              className={`${button} border-brand text-brand hover:bg-brand hover:text-white`}
            >
              Mark done
            </button>
            <button
              type="button"
              onClick={onSnooze}
              aria-label={`Snooze "${task.title}" until tomorrow`}
              className={`${button} border-field hover:border-brand`}
            >
              Snooze
            </button>
          </span>
        )}
      </td>
    </tr>

    {/* The conversation opens under the row. */}
    {commentsOpen && (
      <tr id={conversationId} className="max-lg:block">
        <td colSpan={5} className="px-6 pb-4 max-lg:block max-lg:px-5">
          <div className="rounded-field border border-line bg-card">
            <Conversation task={task} viewer={viewer} compact />
          </div>
        </td>
      </tr>
    )}
    </>
  );
}
