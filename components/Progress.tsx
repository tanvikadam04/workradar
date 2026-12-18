"use client";

import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/Avatar";
import PageTitle from "@/components/PageTitle";
import {
  isDayClosed,
  missedHeading,
  PROGRESS_KIND_TEXT,
  PROGRESS_VIEWS,
  progressCell,
  progressColumns,
  progressCounts,
  progressHeadline,
  progressMissed,
  progressSquareText,
  type ClosedDay,
  type ProgressColumn,
  type ProgressKind,
  type ProgressSquare,
  type ProgressView,
  type Task,
} from "@/lib/rules";
import { PEOPLE, useStore } from "@/lib/store";

const MEMBERS = PEOPLE.filter((p) => p.role === "member").map((p) => p.name);

/**
 * Progress: one square per task, by member and day (or week, in Month): done, missed or
 * still planned. A missed task stays on the day it was first due. Then the same numbers
 * in a table, and why tasks were missed, from the reasons saved at Close the day.
 */
export default function Progress() {
  const state = useStore();
  const [view, setView] = useState<ProgressView>("Week");

  // Progress shows everyone's missed tasks, so it is only in the manager's view.
  if (state.viewer !== "Neha") {
    return (
      <>
        <PageTitle>Progress</PageTitle>
        <p>Progress is only in the manager&apos;s view.</p>
        <Link
          href="/my-tasks"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2"
        >
          Go to my tasks
        </Link>
      </>
    );
  }

  const closed = state.closedDay;
  const team = progressCounts(state.tasks, closed, MEMBERS, view);
  const columns = progressColumns(view);
  const missed = progressMissed(closed, MEMBERS, view);

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <PageTitle>Progress</PageTitle>
          <p className="-mt-5 text-quiet">{progressHeadline(team, view)}</p>
        </div>
        <div
          role="group"
          aria-label="Show progress for"
          className="flex self-start rounded-full border border-line bg-card p-1 lg:self-auto"
        >
          {PROGRESS_VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`min-h-11 rounded-full px-5 font-semibold ${
                view === v ? "bg-brand text-white" : "text-ink hover:bg-page"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <section
          aria-label="Each task as a square"
          className="min-w-0 rounded-card border border-line bg-card px-5 py-5 lg:px-7"
        >
          <Key />
          <SquaresTable tasks={state.tasks} closed={closed} columns={columns} />
          <SquaresByMember tasks={state.tasks} closed={closed} columns={columns} />
        </section>

        <NumbersCard tasks={state.tasks} closed={closed} view={view} team={team} />
      </div>

      <MissedCard missed={missed} dayClosed={isDayClosed(closed)} />
    </>
  );
}

/** What the squares mean. Each kind has its own mark as well as its colour. */
function Key() {
  return (
    <ul aria-label="What the squares mean" className="flex flex-wrap gap-x-6 gap-y-2">
      {(Object.keys(PROGRESS_KIND_TEXT) as ProgressKind[]).map((kind) => (
        <li key={kind} className="flex items-center gap-2">
          <SquareFace kind={kind} small />
          {PROGRESS_KIND_TEXT[kind]}
        </li>
      ))}
    </ul>
  );
}

const SQUARE_CLASS: Record<ProgressKind, string> = {
  done: "bg-square-done text-white",
  missed: "bg-square-missed text-white",
  planned: "border-2 border-square-planned-edge bg-square-planned",
};

/** The look of a square: a tick when done, a cross when missed, empty when still planned. */
function SquareFace({ kind, small }: { kind: ProgressKind; small?: boolean }) {
  const size = small ? "h-5 w-5 rounded-[5px]" : "h-11 w-11 rounded-[9px]";
  const icon = small ? 12 : 18;
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center ${size} ${SQUARE_CLASS[kind]}`}>
      {kind === "done" && (
        <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      )}
      {kind === "missed" && (
        <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M7 7l10 10M17 7 7 17" />
        </svg>
      )}
    </span>
  );
}

/** One task as a square. Opens its details. */
function Square({ square }: { square: ProgressSquare }) {
  const text = progressSquareText(square);
  return (
    <li>
      <Link
        href={`/task/${square.task.id}`}
        aria-label={text}
        title={text}
        className="block rounded-[9px] hover:outline-2 hover:outline-offset-2 hover:outline-ink"
      >
        <SquareFace kind={square.kind} />
      </Link>
    </li>
  );
}

function Squares({ squares }: { squares: ProgressSquare[] }) {
  if (squares.length === 0) return <span className="sr-only">No tasks</span>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {squares.map((s) => (
        <Square key={s.task.id} square={s} />
      ))}
    </ul>
  );
}

type SquaresProps = { tasks: Task[]; closed: ClosedDay | null; columns: ProgressColumn[] };

/** Computer: one row per member, one column per day (or week). */
function SquaresTable({ tasks, closed, columns }: SquaresProps) {
  return (
    <table className="mt-5 hidden w-full table-fixed border-collapse lg:table">
      <caption className="sr-only">Each task as a square, by member and day</caption>
      <thead>
        <tr>
          <th scope="col" className="w-[130px]">
            <span className="sr-only">Member</span>
          </th>
          {columns.map((col) => (
            <th
              key={col.first}
              scope="col"
              aria-label={col.spoken}
              className={`border-b border-line px-1.5 pb-2 text-left font-heading font-bold ${
                col.isCurrent ? "text-brand" : ""
              }`}
            >
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {MEMBERS.map((name) => (
          <tr key={name}>
            <th scope="row" className="py-2.5 pr-2 text-left font-semibold">
              <span className="flex items-center gap-2.5">
                <Avatar name={name} size={36} />
                {name}
              </span>
            </th>
            {columns.map((col) => (
              <td key={col.first} className="border-b border-line px-1.5 py-2.5 align-middle">
                <Squares squares={progressCell(tasks, closed, name, col)} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Phone and tablet: one block per member, with the days under each other. */
function SquaresByMember({ tasks, closed, columns }: SquaresProps) {
  return (
    <ul className="mt-5 flex flex-col divide-y divide-line lg:hidden">
      {MEMBERS.map((name) => (
        <li key={name} className="py-4 first:pt-0 last:pb-0">
          <p className="flex items-center gap-2.5 font-semibold">
            <Avatar name={name} size={36} />
            {name}
          </p>
          <dl className="mt-3 flex flex-col gap-2">
            {columns.map((col) => {
              const squares = progressCell(tasks, closed, name, col);
              return (
                <div key={col.first} className="grid grid-cols-[96px_1fr] items-center gap-2">
                  <dt className={`text-sm font-semibold ${col.isCurrent ? "text-brand" : "text-quiet"}`}>
                    <span aria-hidden="true">{col.label}</span>
                    <span className="sr-only">{col.spoken}</span>
                  </dt>
                  <dd>
                    {squares.length === 0 ? (
                      <span className="text-sm text-quiet">No tasks</span>
                    ) : (
                      <Squares squares={squares} />
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </li>
      ))}
    </ul>
  );
}

/** "In numbers": the same counts as the squares, per member and for the team. */
function NumbersCard({
  tasks,
  closed,
  view,
  team,
}: {
  tasks: Task[];
  closed: ClosedDay | null;
  view: ProgressView;
  team: ReturnType<typeof progressCounts>;
}) {
  const num = "px-2 py-3 text-right tabular-nums";
  return (
    <section aria-labelledby="in-numbers" className="rounded-card border border-line bg-card px-5 py-5 lg:px-7">
      <h2 id="in-numbers" className="font-heading text-2xl font-bold">
        In numbers
      </h2>
      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr className="text-sm text-quiet">
            <th scope="col" className="py-2 pr-2 text-left font-semibold">Member</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">Done</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">Missed</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">Planned</th>
            <th scope="col" className="py-2 pl-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {MEMBERS.map((name) => {
            const c = progressCounts(tasks, closed, [name], view);
            return (
              <tr key={name} className="border-t border-line">
                <th scope="row" className="py-3 pr-2 text-left font-semibold">{name}</th>
                <td className={num}>{c.done}</td>
                <td className={num}>{c.missed}</td>
                <td className={num}>{c.planned}</td>
                <td className={`${num} pr-0`}>{c.total}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink font-bold">
            <th scope="row" className="py-3 pr-2 text-left">Team</th>
            <td className={num}>{team.done}</td>
            <td className={num}>{team.missed}</td>
            <td className={num}>{team.planned}</td>
            <td className={`${num} pr-0`}>{team.total}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

/** "Why 3 tasks were missed": each missed task with the reason saved at Close the day. */
function MissedCard({ missed, dayClosed }: { missed: ClosedDay["missed"]; dayClosed: boolean }) {
  return (
    <section aria-labelledby="why-missed" className="mt-8 rounded-card border border-line bg-card">
      <h2 id="why-missed" className="px-5 py-5 font-heading text-2xl font-bold lg:px-6">
        {missedHeading(missed.length)}
      </h2>
      {missed.length === 0 ? (
        <div className="border-t border-line px-5 py-5 lg:px-6">
          {dayClosed ? (
            <p className="text-quiet">Nothing was missed.</p>
          ) : (
            <>
              <p className="text-quiet">
                Nothing missed yet. Missed tasks and their reasons show here after you close the day.
              </p>
              <Link
                href="/close"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2 hover:text-ink"
              >
                Close the day
              </Link>
            </>
          )}
        </div>
      ) : (
        <table className="w-full border-collapse max-lg:block">
          <thead className="bg-headrow max-lg:hidden">
            <tr>
              <th scope="col" className="py-3 pr-3 pl-6 text-left text-sm font-semibold text-quiet">Task</th>
              <th scope="col" className="w-[260px] px-3 py-3 text-left text-sm font-semibold text-quiet">Owner</th>
              <th scope="col" className="w-[400px] py-3 pr-6 pl-3 text-left text-sm font-semibold text-quiet">Reason</th>
            </tr>
          </thead>
          <tbody className="max-lg:block">
            {missed.map((m) => (
              <tr
                key={m.taskId}
                className="border-t border-line max-lg:grid max-lg:grid-cols-1 max-lg:gap-2 max-lg:px-5 max-lg:py-4"
              >
                <td className="py-3 pr-3 pl-6 font-semibold break-words max-lg:p-0">
                  <Link
                    href={`/task/${m.taskId}`}
                    className="inline-flex min-h-11 items-center underline-offset-2 hover:text-brand hover:underline"
                  >
                    {m.title}
                  </Link>
                </td>
                <td className="px-3 py-3 max-lg:p-0">
                  <PhoneLabel>Owner</PhoneLabel>
                  <span className="flex items-center gap-2">
                    <Avatar name={m.owner} size={30} />
                    {m.owner}
                  </span>
                </td>
                <td className="py-3 pr-6 pl-3 max-lg:p-0">
                  <PhoneLabel>Reason</PhoneLabel>
                  {m.reason}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function PhoneLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-sm font-semibold text-quiet lg:hidden">{children}</span>;
}
