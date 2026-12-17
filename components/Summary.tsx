"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import PageTitle from "@/components/PageTitle";
import { LabelPill } from "@/components/Pills";
import SummaryOutOfDate from "@/components/SummaryOutOfDate";
import {
  chainStepText,
  comingUp,
  newTasksByLabel,
  peopleText,
  problemCountText,
  problemRows,
  shortDay,
  summaryLabel,
  summaryLines,
  summaryNote,
  todayByMember,
  type ProblemRow,
} from "@/lib/rules";
import { PEOPLE, summaryActions, useStore, useSummaryWriting } from "@/lib/store";

const card = "rounded-card border border-line bg-card";
const cardTitle = "font-heading text-2xl font-bold";
const button =
  "min-h-11 rounded-field border-2 border-field bg-card px-5 font-semibold whitespace-nowrap hover:border-brand";

export default function Summary() {
  const state = useStore();
  const writing = useSummaryWriting();
  const people = PEOPLE.map((p) => p.name);

  // Write the summary once, after the page has opened. A saved one is reused.
  useEffect(() => {
    summaryActions.writeIfMissing();
  }, []);

  const rows = problemRows(state.tasks);
  // The first problem shows its chain; the others start hidden. Keys are the problem's task id.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isShown = (row: ProblemRow, i: number) => toggled[row.root.id] ?? i === 0;

  const members = todayByMember(state.tasks, people);
  const byLabel = newTasksByLabel(state.newTasks);
  const days = comingUp(state.tasks);
  const lines = summaryLines(state.summary, state.tasks, state.newTasks);

  return (
    <>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center text-brand underline underline-offset-2 hover:text-ink"
      >
        Back to Today
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="-mt-4">
          <PageTitle>Summary</PageTitle>
          <p className="-mt-5 text-quiet" role="status">
            {summaryNote(state.summary, writing, state.newTasks)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => summaryActions.writeAgain()}
          disabled={writing}
          className={`${button} self-start disabled:cursor-wait disabled:opacity-60 sm:self-auto`}
        >
          {writing ? "Writing…" : "Write it again"}
        </button>
      </div>

      {/* The 3 sentences. The picture leaves them out, but "Write it again" needs somewhere to show its result. */}
      <section aria-labelledby="short-heading" className={`${card} mt-7 px-5 py-5 lg:px-6`}>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 id="short-heading" className={cardTitle}>
            In short
          </h2>
          <span className="text-sm text-quiet">{summaryLabel(state.summary, writing)}</span>
        </div>
        <ul className="mt-2 list-disc pl-5">
          {lines.map((line) => (
            <li key={line} className="py-0.5">
              {line}
            </li>
          ))}
        </ul>
        <SummaryOutOfDate />
      </section>

      {/* What is stuck: one row per problem */}
      <section aria-labelledby="stuck-heading" className={`${card} mt-7`}>
        <div className="flex flex-col gap-1 px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <h2 id="stuck-heading" className={cardTitle}>
            What is stuck
          </h2>
          {rows.length > 0 && (
            <p className="text-sm text-quiet">
              {problemCountText(state.tasks)} The one holding up most people comes first.
            </p>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="border-t border-line px-6 py-5 text-quiet">Nothing is stuck.</p>
        ) : (
          <table className="w-full border-collapse max-md:block">
            <thead className="bg-headrow max-md:hidden">
              <tr className="border-t border-line">
                <Th className="pl-6">Problem</Th>
                <Th className="w-[200px]">Holding up</Th>
                <Th className="w-[150px]">Since</Th>
                <Th className="w-[230px]">Next step</Th>
                <Th className="w-[120px] pr-6">
                  <span className="sr-only">Who waits for whom</span>
                </Th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((row, i) => {
                const shown = isShown(row, i);
                const chainId = `chain-${row.root.id}`;
                return (
                  <Fragment key={row.root.id}>
                    <tr className="border-t border-line max-md:flex max-md:flex-col max-md:gap-2 max-md:px-5 max-md:py-4">
                      <td className="px-3 py-4 pl-6 align-middle font-semibold max-md:p-0">{row.problem}</td>
                      <td className="px-3 py-4 align-middle max-md:p-0">
                        <span className="flex items-center gap-2">
                          <span className="sr-only md:hidden">Holding up </span>
                          <span className="flex -space-x-0.5" aria-hidden="true">
                            {row.people.map((p) => (
                              <span key={p} className="rounded-full ring-2 ring-card">
                                <Avatar name={p} size={32} />
                              </span>
                            ))}
                          </span>
                          <span>{peopleText(row.people.length)}</span>
                          <span className="sr-only">: {row.people.join(", ")}</span>
                        </span>
                      </td>
                      <td className="px-3 py-4 align-middle max-md:p-0">
                        <span className="text-quiet md:hidden">Since </span>
                        {row.since}
                      </td>
                      <td className="px-3 py-4 align-middle max-md:p-0">
                        <span className="text-quiet md:hidden">Next step: </span>
                        {row.nextStep}
                      </td>
                      <td className="px-3 py-4 pr-6 text-right align-middle max-md:p-0 max-md:text-left">
                        <button
                          type="button"
                          aria-expanded={shown}
                          aria-controls={chainId}
                          aria-label={`${shown ? "Hide" : "Show"} who waits for whom: ${row.problem}`}
                          onClick={() => setToggled((t) => ({ ...t, [row.root.id]: !shown }))}
                          className={`${button} border px-5`}
                        >
                          {shown ? "Hide" : "Show"}
                        </button>
                      </td>
                    </tr>
                    {shown && (
                      <tr id={chainId} className="max-md:block">
                        <td colSpan={5} className="px-6 pb-6 max-md:block max-md:px-5">
                          <Chain row={row} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)]">
        {/* Today by member */}
        <section aria-labelledby="members-heading" className={card}>
          <h2 id="members-heading" className={`${cardTitle} px-5 py-5 lg:px-6`}>
            Today by member
          </h2>
          {members.length === 0 ? (
            <p className="border-t border-line px-6 py-5 text-quiet">Nothing is due today.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead className="bg-headrow">
                <tr className="border-t border-line">
                  <Th className="pl-5 lg:pl-6">Member</Th>
                  <Th className="w-[80px] lg:w-[170px]">Done</Th>
                  <Th className="pr-5 lg:pr-6">Note</Th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.member} className="border-t border-line">
                    <td className="px-3 py-4 pl-5 align-middle lg:pl-6">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={m.member} size={32} />
                        {m.member}
                      </span>
                    </td>
                    <td className="px-3 py-4 align-middle whitespace-nowrap">{m.done}</td>
                    <td className="px-3 py-4 pr-5 align-middle lg:pr-6">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* New tasks to sort */}
        <section aria-labelledby="new-heading" className={card}>
          <h2 id="new-heading" className={`${cardTitle} px-5 py-5 lg:px-6`}>
            New tasks to sort
          </h2>
          <table className="w-full border-collapse">
            <thead className="bg-headrow">
              <tr className="border-t border-line">
                <Th className="pl-5 lg:pl-6">Label</Th>
                <Th className="pr-5 lg:pr-6">Tasks</Th>
              </tr>
            </thead>
            <tbody>
              {byLabel.map(({ label, count }) => (
                <tr key={label} className="border-t border-line">
                  <td className="px-3 py-3 pl-5 align-middle lg:pl-6">
                    <LabelPill label={label} />
                  </td>
                  <td className="px-3 py-3 pr-5 align-middle lg:pr-6">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line px-5 py-4 lg:px-6">
            <Link
              href="/new"
              className="inline-flex min-h-11 items-center rounded-field bg-brand px-5 font-semibold text-white hover:bg-ink"
            >
              Sort new tasks
            </Link>
          </div>
        </section>
      </div>

      {/* Coming up this week */}
      <section aria-labelledby="coming-heading" className={`${card} mt-7`}>
        <h2 id="coming-heading" className={`${cardTitle} px-5 py-5 lg:px-6`}>
          Coming up this week
        </h2>
        {days.length === 0 ? (
          <p className="border-t border-line px-6 py-5 text-quiet">Nothing else is planned this week.</p>
        ) : (
          <table className="w-full border-collapse">
            <thead className="bg-headrow">
              <tr className="border-t border-line">
                <Th className="w-[90px] pl-5 lg:w-[300px] lg:pl-6">Day</Th>
                <Th className="w-[70px] lg:w-[240px]">Tasks</Th>
                <Th className="pr-5 lg:pr-6">Main work</Th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="px-3 py-3 pl-5 align-top whitespace-nowrap lg:pl-6">{shortDay(d.day)}</td>
                  <td className="px-3 py-3 align-top">{d.count}</td>
                  <td className="px-3 py-3 pr-5 align-top lg:pr-6">{d.main}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

/** Who waits for whom, from the start of the chain. Arrows point right on a computer and down on a phone. */
function Chain({ row }: { row: ProblemRow }) {
  const steps: { key: string; className: string; body: React.ReactNode }[] = [];
  if (row.outside) {
    steps.push({
      key: "outside",
      className: "border-stuck-ink/15 bg-stuck",
      body: (
        <>
          <p className="text-sm">Outside the team</p>
          <p className="mt-1 font-semibold">{row.outside}</p>
          <p className="mt-1 text-sm">Hasn&apos;t replied yet</p>
        </>
      ),
    });
  }
  for (const task of row.chain) {
    steps.push({
      key: task.id,
      className: "border-line bg-card",
      body: (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Avatar name={task.owner} size={26} />
              {task.owner}
            </span>
            <LabelPill label={task.label} />
          </div>
          <p className="mt-2 font-semibold">
            <Link href={`/task/${task.id}`} className="underline-offset-2 hover:text-brand hover:underline">
              {task.title}
            </Link>
          </p>
          <p className="mt-1 text-sm text-quiet">{chainStepText(task)}</p>
        </>
      ),
    });
  }

  return (
    <ol aria-label={`Who waits for whom: ${row.problem}`} className="flex flex-col gap-2 lg:flex-row">
      {steps.map((step, i) => (
        <li key={step.key} className="flex flex-col gap-2 lg:flex-1 lg:flex-row lg:items-stretch">
          {i > 0 && (
            <span aria-hidden="true" className="flex shrink-0 items-center justify-center text-xl text-quiet lg:px-2">
              <span className="lg:hidden">↓</span>
              <span className="max-lg:hidden">→</span>
            </span>
          )}
          <div className={`flex-1 rounded-field border px-5 py-4 ${step.className}`}>{step.body}</div>
        </li>
      ))}
    </ol>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={`px-3 py-3 text-left text-sm font-semibold text-quiet ${className}`}>
      {children}
    </th>
  );
}
