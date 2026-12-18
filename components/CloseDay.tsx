"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import PageTitle from "@/components/PageTitle";
import DatePicker from "@/components/pickers/DatePicker";
import ListPicker from "@/components/pickers/ListPicker";
import {
  CLOSE_NEW_DATE,
  closedResultText,
  closeHeadline,
  doneToday,
  formatDay,
  formatLongDay,
  formatTodayLine,
  isDayClosed,
  lateCauseText,
  missedReasons,
  notDoneToday,
  REASONS,
  suggestedReason,
  tasksText,
  TODAY,
  toolOf,
  type ClosedDay,
  type Reason,
  type Task,
} from "@/lib/rules";
import { closeDayActions, useStore, type CloseChoice } from "@/lib/store";

const REASON_OPTIONS = REASONS.map((reason) => ({ value: reason, content: reason }));

/**
 * Close the day: give each task due today that isn't done a reason and a new date,
 * then "Save and close". After that, the screen shows what was done, what was missed and why.
 */
export default function CloseDay() {
  const state = useStore();
  // Changes made in the rows. A row without one shows the reason from its status and tomorrow.
  const [choices, setChoices] = useState<Record<string, Partial<CloseChoice>>>({});
  const [justClosed, setJustClosed] = useState(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  // After "Save and close", move the keyboard to the result so it is read out.
  useEffect(() => {
    if (justClosed) resultHeading.current?.focus();
  }, [justClosed]);

  if (isDayClosed(state.closedDay)) {
    return <ClosedResult closed={state.closedDay!} headingRef={resultHeading} />;
  }

  const notDone = notDoneToday(state.tasks);
  const done = doneToday(state.tasks);
  const cause = lateCauseText(state.tasks, notDone);

  function choiceFor(task: Task): CloseChoice {
    return {
      reason: choices[task.id]?.reason ?? suggestedReason(state.tasks, task),
      newDue: choices[task.id]?.newDue ?? CLOSE_NEW_DATE,
    };
  }

  function change(id: string, patch: Partial<CloseChoice>) {
    setChoices((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
  }

  function saveAndClose() {
    closeDayActions.close(Object.fromEntries(notDone.map((t) => [t.id, choiceFor(t)])));
    setJustClosed(true);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <PageTitle>Close the day</PageTitle>
          <p className="-mt-5 text-quiet">{closeHeadline(done.length, notDone.length)}</p>
        </div>
        <button
          type="button"
          onClick={saveAndClose}
          className="min-h-11 rounded-field bg-brand px-6 py-3 font-semibold text-white hover:bg-ink max-sm:w-full"
        >
          Save and close
        </button>
      </div>

      <section aria-labelledby="not-done" className="mt-8 rounded-card border border-line bg-card">
        <div className="px-5 py-5 lg:px-6">
          <h2 id="not-done" className="font-heading text-2xl font-bold">
            Not done
          </h2>
          {notDone.length > 0 && (
            <p className="mt-1">
              Reasons are filled in from each task&apos;s status. Change any that are wrong.
            </p>
          )}
        </div>

        {notDone.length === 0 ? (
          <p className="border-t border-line px-5 py-5 text-quiet lg:px-6">
            Everything due today is done.
          </p>
        ) : (
          <>
            <table className="w-full border-collapse max-lg:block">
              <thead className="bg-headrow max-lg:hidden">
                <tr>
                  <Head className="pl-6">Task</Head>
                  <Head className="w-[150px]">Owner</Head>
                  <Head className="w-[300px]">Reason</Head>
                  <Head className="w-[210px] pr-6">New date</Head>
                </tr>
              </thead>
              <tbody className="max-lg:block">
                {notDone.map((task) => {
                  const choice = choiceFor(task);
                  return (
                    <NotDoneRow
                      key={task.id}
                      task={task}
                      choice={choice}
                      onReason={(reason) => change(task.id, { reason })}
                      onDate={(newDue) => change(task.id, { newDue })}
                    />
                  );
                })}
              </tbody>
            </table>
            {cause && <p className="border-t border-line px-5 py-4 lg:px-6">{cause}</p>}
          </>
        )}
      </section>

      <DoneCard rows={done.map((t) => ({ taskId: t.id, title: t.title, owner: t.owner }))} tasks={state.tasks} />
    </>
  );
}

function Head({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={`px-3 py-3 text-left text-sm font-semibold text-quiet ${className}`}>
      {children}
    </th>
  );
}

function Owner({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2">
      <Avatar name={name} size={30} />
      {name}
    </span>
  );
}

/** One task in "Not done". On a computer, a table row. On a phone, a small card. */
function NotDoneRow({
  task,
  choice,
  onReason,
  onDate,
}: {
  task: Task;
  choice: CloseChoice;
  onReason: (reason: Reason) => void;
  onDate: (date: string) => void;
}) {
  const cell = "px-3 py-4 align-middle max-lg:p-0";
  const phoneLabel = "mb-1 block text-sm font-semibold text-quiet lg:hidden";
  return (
    <tr className="border-t border-line max-lg:grid max-lg:grid-cols-1 max-lg:gap-3 max-lg:px-5 max-lg:py-4">
      <td className={`${cell} pl-6 font-semibold break-words max-lg:pl-0`}>{task.title}</td>
      <td className={cell}>
        <span className={phoneLabel}>Owner</span>
        <Owner name={task.owner} />
      </td>
      <td className={cell}>
        <span className={phoneLabel}>Reason</span>
        <ListPicker
          label={`Reason "${task.title}" wasn't done`}
          value={choice.reason}
          options={REASON_OPTIONS}
          onChange={onReason}
        >
          {choice.reason}
        </ListPicker>
      </td>
      <td className={`${cell} pr-6 max-lg:pr-0`}>
        <span className={phoneLabel}>New date</span>
        <DatePicker
          label={`New date for "${task.title}"`}
          value={choice.newDue}
          owner={task.owner}
          onChange={onDate}
          align="end"
        />
      </td>
    </tr>
  );
}

/** "Done": the tasks finished today, with the tool each came from. */
function DoneCard({
  rows,
  tasks,
}: {
  rows: ClosedDay["done"];
  tasks: Task[];
}) {
  return (
    <section aria-labelledby="done" className="mt-8 rounded-card border border-line bg-card">
      <h2 id="done" className="px-5 py-5 font-heading text-2xl font-bold lg:px-6">
        Done
      </h2>
      {rows.length === 0 ? (
        <p className="border-t border-line px-5 py-5 text-quiet lg:px-6">
          Nothing due today is done yet.
        </p>
      ) : (
        <table className="w-full border-collapse">
          <thead className="bg-headrow">
            <tr>
              <Head className="pl-5 lg:pl-6">Task</Head>
              <Head className="w-[120px] lg:w-[330px]">Owner</Head>
              <Head className="w-[90px] pr-5 lg:w-[280px] lg:pr-6">From</Head>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const task = tasks.find((t) => t.id === row.taskId);
              const from = task ? (toolOf(task) ?? "WorkRadar") : "";
              return (
                <tr key={row.taskId} className="border-t border-line">
                  <td className="py-3 pr-3 pl-5 font-semibold break-words lg:pl-6">{row.title}</td>
                  <td className="px-3 py-3">
                    <Owner name={row.owner} />
                  </td>
                  <td className="py-3 pr-5 pl-3 lg:pr-6">{from}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** After "Save and close": how many were done, how many were missed, and why. */
function ClosedResult({
  closed,
  headingRef,
}: {
  closed: ClosedDay;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { tasks } = useStore();
  const reasons = missedReasons(closed.missed);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <PageTitle>Close the day</PageTitle>
          <p className="-mt-5 text-quiet">{formatTodayLine(TODAY)}. The day is closed.</p>
        </div>
        <Link
          href="/progress"
          className="inline-flex min-h-11 items-center justify-center rounded-field bg-brand px-6 py-3 font-semibold text-white hover:bg-ink max-sm:w-full"
        >
          See progress
        </Link>
      </div>

      <section aria-labelledby="result" className="mt-8 rounded-card border border-line bg-card px-5 py-5 lg:px-6">
        <h2
          id="result"
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-2xl font-bold outline-none"
        >
          {closedResultText(closed)}
        </h2>
        <dl className="mt-4 flex flex-wrap gap-3">
          <div className="min-w-[140px] rounded-field bg-done px-4 py-3 text-done-ink">
            <dt className="text-sm font-semibold">Done</dt>
            <dd className="font-heading text-3xl font-bold">{closed.done.length}</dd>
          </div>
          <div className="min-w-[140px] rounded-field bg-stuck px-4 py-3 text-stuck-ink">
            <dt className="text-sm font-semibold">Missed</dt>
            <dd className="font-heading text-3xl font-bold">{closed.missed.length}</dd>
          </div>
        </dl>

        {reasons.length > 0 && (
          <>
            <h3 className="mt-6 text-lg font-bold">Why tasks were missed</h3>
            <ul className="mt-2 divide-y divide-line rounded-field border border-line">
              {reasons.map(({ reason, count }) => (
                <li key={reason} className="flex justify-between gap-4 px-4 py-3">
                  <span>{reason}</span>
                  <span className="font-semibold whitespace-nowrap">{tasksText(count)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {closed.cause && <p className="mt-4">{closed.cause}</p>}
      </section>

      <section aria-labelledby="missed" className="mt-8 rounded-card border border-line bg-card">
        <h2 id="missed" className="px-5 py-5 font-heading text-2xl font-bold lg:px-6">
          Missed
        </h2>
        {closed.missed.length === 0 ? (
          <p className="border-t border-line px-5 py-5 text-quiet lg:px-6">
            Nothing was missed today.
          </p>
        ) : (
          <table className="w-full border-collapse max-lg:block">
            <thead className="bg-headrow max-lg:hidden">
              <tr>
                <Head className="pl-6">Task</Head>
                <Head className="w-[150px]">Owner</Head>
                <Head className="w-[280px]">Reason</Head>
                <Head className="w-[140px]">First due</Head>
                <Head className="w-[140px] pr-6">New date</Head>
              </tr>
            </thead>
            <tbody className="max-lg:block">
              {closed.missed.map((m) => (
                <tr
                  key={m.taskId}
                  className="border-t border-line max-lg:grid max-lg:grid-cols-2 max-lg:gap-3 max-lg:px-5 max-lg:py-4"
                >
                  <td className="py-3 pr-3 pl-6 font-semibold break-words max-lg:col-span-2 max-lg:p-0">
                    {m.title}
                  </td>
                  <td className="px-3 py-3 max-lg:col-span-2 max-lg:p-0">
                    <PhoneLabel>Owner</PhoneLabel>
                    <Owner name={m.owner} />
                  </td>
                  <td className="px-3 py-3 max-lg:col-span-2 max-lg:p-0">
                    <PhoneLabel>Reason</PhoneLabel>
                    {m.reason}
                  </td>
                  <td className="px-3 py-3 max-lg:p-0">
                    <PhoneLabel>First due</PhoneLabel>
                    <Day iso={m.firstDue} />
                  </td>
                  <td className="py-3 pr-6 pl-3 max-lg:p-0">
                    <PhoneLabel>New date</PhoneLabel>
                    <Day iso={m.newDue} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <DoneCard rows={closed.done} tasks={tasks} />
    </>
  );
}

function PhoneLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-sm font-semibold text-quiet lg:hidden">{children}</span>;
}

function Day({ iso }: { iso: string }) {
  return (
    <>
      <span aria-hidden="true">{formatDay(iso)}</span>
      <span className="sr-only">{formatLongDay(iso)}</span>
    </>
  );
}
