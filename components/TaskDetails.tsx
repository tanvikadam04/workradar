"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import Conversation, { commentBoxId } from "@/components/Conversation";
import OpenInTool from "@/components/OpenInTool";
import PageTitle from "@/components/PageTitle";
import { LabelPill } from "@/components/Pills";
import DatePicker from "@/components/pickers/DatePicker";
import LabelPicker from "@/components/pickers/LabelPicker";
import OwnerPicker from "@/components/pickers/OwnerPicker";
import ReleasePicker from "@/components/pickers/ReleasePicker";
import StatusPicker from "@/components/pickers/StatusPicker";
import TypePicker from "@/components/pickers/TypePicker";
import {
  dateMoveWarning,
  findTask,
  formatDay,
  isSnoozed,
  isStuck,
  statusNote,
  stuckSinceText,
  tasksWaitingOn,
  TOMORROW,
  toolInSentence,
  toolOf,
  waitingText,
  type Task,
} from "@/lib/rules";
import { backLink, useCameFrom } from "@/lib/cameFrom";
import { taskActions, useStore, type UndoTicket } from "@/lib/store";

/** After Mark done or Snooze: what happened, and what Undo needs. */
type Recent = { message: string; ticket: UndoTicket };

const CARD = "rounded-card border border-line bg-card";
const CARD_TITLE = "font-heading text-2xl font-bold";
const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-field border px-5 font-semibold whitespace-nowrap";

export default function TaskDetails({ id }: { id: string }) {
  const state = useStore();
  const task = findTask(state.tasks, id);
  const [recent, setRecent] = useState<Recent | null>(null);
  const [dateMoved, setDateMoved] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const cameFrom = useCameFrom();
  // After Mark done, Snooze or Undo, move the keyboard to the button that replaced the one pressed.
  const focusId = useRef<string | null>(null);

  useEffect(() => {
    if (!focusId.current) return;
    document.getElementById(focusId.current)?.focus();
    focusId.current = null;
  });

  if (!task) return <NotFound />;
  const tool = toolOf(task);

  // Only the manager plans: owner, due date, label, type, release, Snooze and Mark done.
  const canPlan = state.viewer === "Neha";
  const waiting = tasksWaitingOn(state.tasks, task.id);
  const blockedBy = task.blockedByTaskId ? findTask(state.tasks, task.blockedByTaskId) : undefined;

  /** Any other change ends the chance to Undo, so Undo never wipes it out. */
  function change(run: () => void) {
    setRecent(null);
    run();
  }

  function remember(ticket: UndoTicket | null, message: string) {
    if (!ticket) return;
    setRecent({ message, ticket });
    setAnnouncement(message);
    focusId.current = "undo";
  }

  function undo() {
    if (!recent) return;
    taskActions.undo(recent.ticket);
    setRecent(null);
    setAnnouncement("Change undone.");
    focusId.current = "mark-done";
  }

  function bringBack(current: Task) {
    taskActions.bringBack(current.id);
    setAnnouncement("Brought back. It's in the lists again.");
    focusId.current = "mark-done";
  }

  const back = backLink(cameFrom, canPlan ? "/feed" : "/my-tasks");

  return (
    <>
      <Link
        href={back.href}
        className="mt-6 inline-flex min-h-11 items-center text-brand underline underline-offset-2 hover:text-ink"
      >
        {back.text}
      </Link>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {/* Title, where it came from, and the main buttons */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="[&>h1]:mt-2 [&>h1]:mb-1">
            <PageTitle>{task.title}</PageTitle>
          </div>
          <p className="text-quiet">From {task.sourceDetail}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {tool && <OpenInTool tool={tool} look="button" />}
          {recent ? (
            <>
              <span className="font-semibold">{recent.message}</span>
              <button id="undo" type="button" onClick={undo} className={`${BUTTON} border-brand text-brand`}>
                Undo
              </button>
              <button
                type="button"
                onClick={() => document.getElementById(commentBoxId(task.id))?.focus()}
                className={`${BUTTON} border-field bg-card hover:border-brand`}
              >
                Add a comment
              </button>
            </>
          ) : isSnoozed(task) ? (
            <>
              <span className="font-semibold">Snoozed until {formatDay(task.snoozedUntil ?? TOMORROW)}.</span>
              {canPlan && (
                <button
                  type="button"
                  onClick={() => bringBack(task)}
                  className={`${BUTTON} border-brand text-brand`}
                >
                  Bring back
                </button>
              )}
            </>
          ) : task.status === "Done" ? (
            <span className="font-semibold">This task is done.</span>
          ) : (
            canPlan && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    remember(taskActions.snooze(task.id), `Snoozed until ${formatDay(TOMORROW)}.`)
                  }
                  className={`${BUTTON} border-field bg-card hover:border-brand`}
                >
                  Snooze
                </button>
                <button
                  id="mark-done"
                  type="button"
                  onClick={() => remember(taskActions.markDone(task.id), "Marked done.")}
                  className={`${BUTTON} border-brand bg-brand text-white hover:bg-ink hover:border-ink`}
                >
                  Mark done
                </button>
              </>
            )
          )}
        </div>
      </div>

      {/* Owner, due date, label, status, type and release */}
      <section aria-label="Task settings" className={`${CARD} mt-7 p-5 lg:p-6`}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-[repeat(6,190px)]">
          <Field name="Owner">
            {canPlan ? (
              <OwnerPicker
                label="Owner"
                value={task.owner}
                onChange={(owner) => change(() => taskActions.setOwner(task.id, owner))}
              />
            ) : (
              <ReadOnly>
                <Avatar name={task.owner} />
                {task.owner}
              </ReadOnly>
            )}
          </Field>

          <Field name="Due">
            {canPlan ? (
              <DatePicker
                label="Due date"
                value={task.due}
                owner={task.owner}
                align="end-on-phone"
                onChange={(due) =>
                  change(() => {
                    taskActions.setDue(task.id, due);
                    setDateMoved(true);
                  })
                }
              />
            ) : (
              <ReadOnly>{formatDay(task.due)}</ReadOnly>
            )}
          </Field>

          <Field name="Label">
            {canPlan ? (
              <LabelPicker
                label="Label"
                value={task.label}
                onChange={(label) => change(() => taskActions.setLabel(task.id, label))}
              />
            ) : (
              <ReadOnly>
                <LabelPill label={task.label} />
              </ReadOnly>
            )}
          </Field>

          <Field name="Status">
            <StatusPicker
              label="Status"
              value={task.status}
              align="end-on-phone"
              onChange={(status) => change(() => taskActions.setStatus(task.id, status))}
            />
          </Field>

          <Field name="Type">
            {canPlan ? (
              <TypePicker
                label="Type"
                value={task.type}
                onChange={(type) => change(() => taskActions.setType(task.id, type))}
              />
            ) : (
              <ReadOnly>{task.type}</ReadOnly>
            )}
          </Field>

          <Field name="Release">
            {canPlan ? (
              <ReleasePicker
                label="Release"
                value={task.release}
                align="end-on-phone"
                onChange={(release) => change(() => taskActions.setRelease(task.id, release))}
              />
            ) : (
              <ReadOnly>{task.release ?? "None"}</ReadOnly>
            )}
          </Field>
        </div>

        <p className="mt-4 text-sm text-quiet">{statusNote(task, state.viewer)}</p>

        {dateMoved && waiting.length > 0 && (
          <div role="status" className="mt-4 rounded-field border border-urgent bg-urgent/20 px-4 py-3">
            {waiting.map((other) => (
              <p key={other.id} className="flex gap-2">
                <span aria-hidden="true" className="font-bold">
                  !
                </span>
                <span>{dateMoveWarning(other)}</span>
              </p>
            ))}
          </div>
        )}
      </section>

      {/* On a computer: two columns. On a phone: one column, with the stuck card first. */}
      <div className="mt-7 flex flex-col gap-7 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-7 max-lg:contents">
          <section aria-labelledby="message-title" className={`${CARD} order-2 p-5 lg:p-6`}>
            <h2 id="message-title" className={CARD_TITLE}>
              Message
            </h2>
            {task.message ? (
              <p className="mt-3">&ldquo;{task.message}&rdquo;</p>
            ) : (
              <p className="mt-3 text-quiet">No message. This task was written in WorkRadar.</p>
            )}
          </section>

          <section aria-labelledby="comments-title" className={`${CARD} order-3`}>
            <h2 id="comments-title" className={`${CARD_TITLE} px-5 pt-5 pb-4 lg:px-6 lg:pt-6`}>
              Comments
            </h2>
            <Conversation task={task} viewer={state.viewer} />
          </section>
        </div>

        <div className="flex flex-col gap-7 lg:w-[340px] lg:shrink-0 max-lg:contents">
          {isStuck(task) && (
            <section
              aria-labelledby="stuck-title"
              className="order-1 rounded-card bg-stuck p-5 lg:p-6"
            >
              <h2 id="stuck-title" className="flex items-center gap-2 font-bold text-stuck-ink">
                <FlagIcon />
                {stuckSinceText(task)}
              </h2>
              <p className="mt-2">{waitingText(task)}</p>
              {blockedBy && (
                <p className="mt-2">
                  This task waits for{" "}
                  <Link
                    href={`/task/${blockedBy.id}`}
                    className="font-semibold underline underline-offset-2 hover:text-stuck-ink"
                  >
                    {blockedBy.title}
                  </Link>
                  .
                </p>
              )}
              {waiting.map((other) => (
                <p key={other.id} className="mt-2">
                  {other.owner} is waiting for this task:{" "}
                  <Link
                    href={`/task/${other.id}`}
                    className="font-semibold underline underline-offset-2 hover:text-stuck-ink"
                  >
                    {other.title}
                  </Link>
                </p>
              ))}
            </section>
          )}

          <History task={task} />
        </div>
      </div>

      <p className="mt-7 text-sm text-quiet">
        Changes stay in WorkRadar.{tool && ` Nothing is sent to ${toolInSentence(tool)}.`}
      </p>
    </>
  );
}

function Field({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      {/* The picker reads its own name aloud, so this visible name is hidden from screen readers. */}
      <span aria-hidden="true" className="mb-2 block text-sm text-quiet">
        {name}
      </span>
      {children}
    </div>
  );
}

/** What a member sees for a field only the manager can change. */
function ReadOnly({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-[46px] items-center gap-2 rounded-field border border-line bg-page px-3 text-[15px]">
      {children}
    </span>
  );
}

function History({ task }: { task: Task }) {
  return (
    <section aria-labelledby="history-title" className={`${CARD} order-4 overflow-hidden`}>
      <h2 id="history-title" className={`${CARD_TITLE} px-5 pt-5 pb-4 lg:px-6 lg:pt-6`}>
        History
      </h2>
      {task.history.length === 0 ? (
        <p className="border-t border-line px-5 py-4 text-quiet lg:px-6">No changes yet.</p>
      ) : (
        <table className="w-full border-collapse">
          <thead className="bg-headrow">
            <tr>
              <th scope="col" className="w-[110px] px-5 py-3 text-left text-sm font-semibold text-quiet lg:pl-6">
                Time
              </th>
              <th scope="col" className="px-5 py-3 text-left text-sm font-semibold text-quiet lg:pr-6">
                Change
              </th>
            </tr>
          </thead>
          <tbody>
            {task.history.map((line, index) => (
              <tr key={index} className="border-t border-line">
                <td className="px-5 py-3 align-top whitespace-nowrap lg:pl-6">{line.at}</td>
                <td className="px-5 py-3 align-top lg:pr-6">{line.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function NotFound() {
  return (
    <div className={`${CARD} mx-auto mt-10 max-w-xl p-8 text-center`}>
      <PageTitle>We can&apos;t find this task</PageTitle>
      <p className="-mt-3 text-quiet">The link may be wrong, or the task may have been removed.</p>
      <Link
        href="/feed"
        className={`${BUTTON} mt-6 border-brand bg-brand text-white hover:bg-ink hover:border-ink`}
      >
        Go to the priority feed
      </Link>
    </div>
  );
}

function FlagIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}
