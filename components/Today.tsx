"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import Conversation, { commentBoxId } from "@/components/Conversation";
import PageTitle from "@/components/PageTitle";
import { LabelPill } from "@/components/Pills";
import SummaryOutOfDate from "@/components/SummaryOutOfDate";
import {
  activityStatusClass,
  attentionItems,
  barKind,
  summaryLabel,
  summaryLines,
  dayCards,
  doneOfText,
  findTask,
  formatDay,
  formatTodayLine,
  stuckTasks,
  stuckWhen,
  TODAY,
  topWorkByMember,
  waitingForText,
  type AttentionItem,
  type BarKind,
  type Task,
} from "@/lib/rules";
import {
  actions,
  PEOPLE,
  summaryActions,
  SYNC,
  taskActions,
  useStore,
  useSummaryWriting,
  type UndoTicket,
} from "@/lib/store";

/** A task just marked done or kept open here. Its row stays in place with Undo until the user leaves. */
type Recent = { message: string; ticket: UndoTicket; canComment: boolean };

const card = "rounded-card border border-line bg-card";
const cardTitle = "font-heading text-2xl font-bold";
const button = "min-h-11 rounded-field border bg-card px-4 font-semibold whitespace-nowrap";
const link =
  "inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2 hover:text-ink";

export default function Today() {
  const state = useStore();
  const [recent, setRecent] = useState<Record<string, Recent>>({});
  const [openComments, setOpenComments] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  // After a change, move the keyboard to the button that replaced the one pressed.
  const focusId = useRef<string | null>(null);

  useEffect(() => {
    if (!focusId.current) return;
    document.getElementById(focusId.current)?.focus();
    focusId.current = null;
  });

  // Write the summary once, after the page has opened. A saved one is reused.
  useEffect(() => {
    summaryActions.writeIfMissing();
  }, []);

  const people = PEOPLE.map((p) => p.name);
  const days = dayCards(state.tasks);
  const writing = useSummaryWriting();
  const summary = summaryLines(state.summary, state.tasks, state.newTasks);
  const attention = attentionItems(state.tasks, state.newTasks, Object.keys(recent));
  const stuck = stuckTasks(state.tasks);
  const topWork = topWorkByMember(state.tasks, people);
  const topWorkTasks = topWork.flatMap((g) => g.tasks);

  function remember(task: Task, ticket: UndoTicket | null, message: string, canComment: boolean) {
    if (!ticket) return;
    setRecent((r) => ({ ...r, [task.id]: { message, ticket, canComment } }));
    setAnnouncement(`${task.title}: ${message}`);
    focusId.current = `today-undo-${task.id}`;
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
    focusId.current = `today-done-${task.id}`;
  }

  /** "Add a comment" beside Undo: open the shared conversation and move the keyboard into its box. */
  function addComment(task: Task) {
    setOpenComments((ids) => (ids.includes(task.id) ? ids : [...ids, task.id]));
    focusId.current = commentBoxId(task.id);
  }

  /** "Try again" on an error banner: remove it and keep the keyboard near where it was. */
  function tryAgain(which: "slackDown" | "summaryFailed", message: string) {
    actions.tryAgain(which);
    setAnnouncement(message);
    focusId.current = "today-date";
  }

  return (
    <>
      <PageTitle>Today</PageTitle>
      <p id="today-date" tabIndex={-1} className="-mt-5 text-quiet">
        {formatTodayLine(TODAY)}
      </p>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {state.demo.slackDown && (
        <ErrorBanner
          id="slack-banner"
          className="bg-stuck"
          title="Slack isn't connected right now"
          text={`The last update was at ${SYNC.slackLastUpdate}. Jira, GitHub and email are up to date.`}
          buttonClass="border-brand bg-brand text-white hover:bg-ink"
          onTryAgain={() => tryAgain("slackDown", "Slack is connected again.")}
        />
      )}

      {/* Five day cards, Monday to Friday */}
      <section aria-labelledby="week-heading" className="mt-8">
        <h2 id="week-heading" className="sr-only">
          This week
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr_1fr_1fr]">
          {days.map((day) => (
            <li
              key={day.day}
              className={`rounded-card bg-card px-5 py-4 ${
                day.isToday ? "border-2 border-brand" : "border border-line"
              }`}
            >
              <p className="sr-only">{day.spoken}</p>
              <div aria-hidden="true">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className={`font-heading font-bold ${day.isToday ? "text-[22px]" : "text-lg"}`}>
                    {formatDay(day.day).split(" ").slice(0, 2).join(" ")}
                    {day.isToday && ", today"}
                  </span>
                  <span className="text-sm text-quiet">{day.line}</span>
                </div>
                <div className="mt-2 flex gap-1">
                  {day.bars.map((kind, i) => (
                    <Bar key={i} kind={kind} />
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-quiet">
          <Legend kind="done" text="Done" />
          <Legend kind="stuck" text="Stuck" />
          <Legend kind="open" text="Still open" />
        </p>
      </section>

      {/* Summary, or a banner when it didn't load */}
      {state.demo.summaryFailed ? (
        <ErrorBanner
          id="summary-banner"
          className="bg-warn"
          title="The summary didn't load"
          text="Your tasks still work, because they don't depend on AI."
          buttonClass="border-field bg-card hover:border-brand"
          onTryAgain={() => tryAgain("summaryFailed", "The summary is back.")}
        />
      ) : (
        <section
          aria-labelledby="summary-heading"
          className={`${card} mt-7 flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between lg:px-6`}
        >
          <div>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 id="summary-heading" className={cardTitle}>
                Summary
              </h2>
              <span className="text-sm text-quiet" role="status">
                {summaryLabel(state.summary, writing)}
              </span>
            </div>
            <ul className="mt-2 list-disc pl-5">
              {summary.map((line) => (
                <li key={line} className="py-0.5">
                  {line}
                </li>
              ))}
            </ul>
            <SummaryOutOfDate />
          </div>
          <Link
            href="/summary"
            className={`${button} inline-flex shrink-0 items-center self-start border-field hover:border-brand lg:self-center`}
          >
            View full summary
          </Link>
        </section>
      )}

      <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1fr)]">
        {/* Needs your attention */}
        <section aria-labelledby="attention-heading" className={card}>
          <h2 id="attention-heading" className={`${cardTitle} px-5 py-5 lg:px-6`}>
            Needs your attention
          </h2>
          {attention.length === 0 ? (
            <p className="border-t border-line px-6 py-5 text-quiet">Nothing needs you right now.</p>
          ) : (
            <table className="w-full border-collapse max-md:block">
              <thead className="bg-headrow max-md:hidden">
                <tr className="border-t border-line">
                  <Th className="pl-6">Task</Th>
                  <Th className="w-[150px]">Label</Th>
                  <Th className="w-[300px] pr-6">What to do</Th>
                </tr>
              </thead>
              <tbody className="max-md:block">
                {attention.map((item) => {
                  const task = item.kind === "new" ? undefined : findTask(state.tasks, item.id);
                  return (
                    <AttentionRow
                      key={`${item.kind}-${item.id}`}
                      item={item}
                      task={task}
                      viewer={state.viewer}
                      recent={recent[item.id]}
                      commentsOpen={openComments.includes(item.id)}
                      onDone={() =>
                        task && remember(task, taskActions.markDone(task.id), "Marked done.", true)
                      }
                      onNotYet={() =>
                        task && remember(task, taskActions.notDoneYet(task.id), "Kept open.", true)
                      }
                      onUndo={() => task && undo(task)}
                      onAddComment={() => task && addComment(task)}
                    />
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* Who is stuck */}
        <section aria-labelledby="stuck-heading" className={card}>
          <div className="flex items-center justify-between gap-3 px-5 py-4 lg:px-6">
            <h2 id="stuck-heading" className={cardTitle}>
              Who is stuck
            </h2>
            <Link href="/summary" className={link}>
              See details
            </Link>
          </div>
          {stuck.length === 0 ? (
            <p className="border-t border-line px-6 py-5 text-quiet">No one is stuck.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead className="bg-headrow">
                <tr className="border-t border-line">
                  <Th className="w-[120px] pl-5 lg:pl-6">Member</Th>
                  <Th className="pr-5 lg:pr-6">Waiting for</Th>
                </tr>
              </thead>
              <tbody>
                {stuck.map((task) => {
                  const when = stuckWhen(task);
                  return (
                    <tr key={task.id} className="border-t border-line">
                      <td className="px-3 py-4 pl-5 align-middle lg:pl-6">
                        <span className="flex items-center gap-2.5">
                          <Avatar name={task.owner} size={30} />
                          {task.owner}
                        </span>
                      </td>
                      <td className="px-3 py-4 pr-5 align-middle lg:pr-6">
                        <p>{waitingForText(task)}</p>
                        <p className="text-sm text-quiet">
                          <Link
                            href={`/task/${task.id}`}
                            className="underline-offset-2 hover:text-brand hover:underline"
                          >
                            {task.title}
                          </Link>
                          {when && `, since ${when}`}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Top work today */}
      <section aria-labelledby="top-heading" className={`${card} mt-7 px-5 py-5 lg:px-6`}>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="top-heading" className={cardTitle}>
            Top work today
          </h2>
          <p className="text-sm text-quiet">{doneOfText(topWorkTasks)}</p>
        </div>
        {topWork.length === 0 ? (
          <p className="mt-4 text-quiet">Nothing is due today.</p>
        ) : (
          <ul className="mt-4">
            {topWork.map((group) => (
              <li
                key={group.member}
                className="flex flex-col gap-3 border-t border-line py-4 sm:flex-row sm:items-center"
              >
                <span className="flex w-[120px] shrink-0 items-center gap-2.5 font-semibold">
                  <Avatar name={group.member} size={40} />
                  {group.member}
                </span>
                <ul className="flex flex-wrap gap-2">
                  {group.tasks.map((task) => (
                    <li key={task.id}>
                      <WorkChip task={task} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* What happened today */}
      <section aria-labelledby="happened-heading" className={`${card} mt-7`}>
        <h2 id="happened-heading" className={`${cardTitle} px-5 py-5 lg:px-6`}>
          What happened today
        </h2>
        {state.activity.length === 0 ? (
          <p className="border-t border-line px-6 py-5 text-quiet">Nothing has happened yet today.</p>
        ) : (
          <table className="w-full border-collapse max-md:block">
            <thead className="bg-headrow max-md:hidden">
              <tr className="border-t border-line">
                <Th className="w-[160px] pl-6">Time</Th>
                <Th className="w-[200px]">Who</Th>
                <Th>What happened</Th>
                <Th className="w-[180px]">From</Th>
                <Th className="w-[180px] pr-6">Status</Th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {state.activity.map((line, i) => (
                <tr
                  key={line.id ?? `${line.at}-${i}`}
                  className="border-t border-line max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-1 max-md:px-5 max-md:py-4"
                >
                  <td className="px-3 py-4 pl-6 align-middle text-quiet max-md:p-0 md:text-ink">{line.at}</td>
                  <td className="px-3 py-4 align-middle max-md:order-first max-md:p-0">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={line.who} size={30} />
                      {line.who}
                    </span>
                  </td>
                  <td className="px-3 py-4 align-middle max-md:col-span-2 max-md:p-0">{line.text}</td>
                  <td className="px-3 py-4 align-middle max-md:p-0">
                    <span className="sr-only md:hidden">From </span>
                    {line.source}
                  </td>
                  <td className="px-3 py-4 pr-6 align-middle max-md:p-0">
                    {line.status && (
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ${activityStatusClass(line.status)}`}
                      >
                        {line.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

/** A banner for something that failed, with "Try again". The words say what went wrong, not only the colour. */
function ErrorBanner({
  id,
  className,
  title,
  text,
  buttonClass,
  onTryAgain,
}: {
  id: string;
  className: string;
  title: string;
  text: string;
  buttonClass: string;
  onTryAgain: () => void;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`mt-7 flex flex-col gap-3 rounded-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-6 ${className}`}
    >
      <div>
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          {title}
        </h2>
        <p>{text}</p>
      </div>
      <button type="button" onClick={onTryAgain} className={`min-h-11 shrink-0 self-start rounded-field border-2 px-5 font-semibold whitespace-nowrap sm:self-center ${buttonClass}`}>
        Try again
      </button>
    </section>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={`px-3 py-3 text-left text-sm font-semibold text-quiet ${className}`}>
      {children}
    </th>
  );
}

const BAR_CLASS: Record<BarKind, string> = {
  done: "bg-done-ink",
  stuck: "bg-immediate",
  open: "bg-field",
};

function Bar({ kind }: { kind: BarKind }) {
  return <span className={`h-2 flex-1 rounded-full ${BAR_CLASS[kind]}`} />;
}

function Legend({ kind, text }: { kind: BarKind; text: string }) {
  return (
    <span className="flex items-center gap-1.5" aria-hidden="true">
      <span className={`inline-block h-2 w-5 rounded-full ${BAR_CLASS[kind]}`} />
      {text}
    </span>
  );
}

function AttentionRow({
  item,
  task,
  viewer,
  recent,
  commentsOpen,
  onDone,
  onNotYet,
  onUndo,
  onAddComment,
}: {
  item: AttentionItem;
  task?: Task;
  viewer: string;
  recent?: Recent;
  commentsOpen: boolean;
  onDone: () => void;
  onNotYet: () => void;
  onUndo: () => void;
  onAddComment: () => void;
}) {
  const cell = "px-3 py-3 align-middle max-md:p-0";
  const conversationId = `today-conversation-${item.id}`;

  let action: React.ReactNode;
  if (item.kind === "new") {
    action = (
      <Link href="/new" className={link} aria-label={`Choose an owner for "${item.title}"`}>
        Choose an owner
      </Link>
    );
  } else if (item.kind === "immediate") {
    action = (
      <Link href={`/task/${item.id}`} className={link} aria-label={`Open the task "${item.title}"`}>
        Open the task
      </Link>
    );
  } else if (recent) {
    action = (
      <span className="flex flex-wrap items-center gap-3">
        <span className="font-semibold">{recent.message}</span>
        <button
          id={`today-undo-${item.id}`}
          type="button"
          onClick={onUndo}
          aria-label={`Undo for "${item.title}"`}
          className={`${button} border-brand text-brand`}
        >
          Undo
        </button>
        {recent.canComment && (
          <button
            type="button"
            onClick={onAddComment}
            aria-expanded={commentsOpen}
            aria-controls={conversationId}
            aria-label={`Add a comment to "${item.title}"`}
            className={`${button} border-field hover:border-brand`}
          >
            Add a comment
          </button>
        )}
      </span>
    );
  } else {
    action = (
      <span className="flex flex-wrap gap-3">
        <button
          id={`today-done-${item.id}`}
          type="button"
          onClick={onDone}
          aria-label={`Mark "${item.title}" done`}
          className={`${button} border-field hover:border-brand`}
        >
          Mark done
        </button>
        <button
          type="button"
          onClick={onNotYet}
          aria-label={`"${item.title}" isn't done yet`}
          className={`${button} border-field hover:border-brand`}
        >
          Not yet
        </button>
      </span>
    );
  }

  return (
    <>
      <tr
        className={`border-t border-line max-md:flex max-md:flex-col max-md:gap-2 max-md:px-5 max-md:py-4 ${
          recent ? "bg-page/60" : ""
        }`}
      >
        <td className={`${cell} pl-6 max-md:pl-0`}>
          <p className={`font-semibold ${recent ? "text-quiet" : ""}`}>
            {item.kind === "new" ? (
              item.title
            ) : (
              <Link
                href={`/task/${item.id}`}
                className="underline-offset-2 hover:text-brand hover:underline focus-visible:underline"
              >
                {item.title}
              </Link>
            )}
          </p>
          <p className="text-sm text-quiet">{item.note}</p>
        </td>
        <td className={cell}>
          <LabelPill label={item.label} />
        </td>
        <td className={`${cell} pr-6 max-md:pr-0`}>{action}</td>
      </tr>

      {/* The shared conversation opens under the row. */}
      {task && commentsOpen && (
        <tr id={conversationId} className="max-md:block">
          <td colSpan={3} className="px-6 pb-4 max-md:block max-md:px-5">
            <div className="rounded-field border border-line bg-card">
              <Conversation task={task} viewer={viewer} compact />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/** One task in "Top work today". The icon and the words say its state, not only the colour. */
function WorkChip({ task }: { task: Task }) {
  const kind = barKind(task);
  const style = {
    done: "bg-done text-done-ink",
    stuck: "bg-stuck text-stuck-ink",
    open: "bg-inprogress text-ink",
  }[kind];
  const spoken = { done: "Done: ", stuck: "Stuck: ", open: "" }[kind];

  return (
    <Link
      href={`/task/${task.id}`}
      className={`inline-flex min-h-11 items-center gap-2 rounded-field px-4 font-semibold hover:underline ${style}`}
    >
      {kind === "done" && <CheckIcon />}
      {kind === "stuck" && <FlagIcon />}
      <span className="sr-only">{spoken}</span>
      {kind === "open" ? `${task.title}, ${task.status.toLowerCase()}` : task.title}
    </Link>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function FlagIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 21V4h11l-2 4 2 4H5" />
    </svg>
  );
}
