"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AddTaskForm from "@/components/AddTaskForm";
import Avatar from "@/components/Avatar";
import PageTitle from "@/components/PageTitle";
import {
  findTask,
  formatDay,
  formatLongDay,
  LABELS,
  LABEL_INFO,
  monthWeeks,
  PLAN_MONTH,
  PLAN_VIEWS,
  planCardClass,
  planCardDetail,
  planCell,
  planCheck,
  planCheckLines,
  planDayCount,
  planDays,
  planDayText,
  planHeadline,
  planWeekCount,
  planWeekText,
  TODAY,
  type PlanView,
  type PlanWeek,
  type Task,
} from "@/lib/rules";
import { newTaskActions, PEOPLE, useStore, type NewTaskFields, type SortTicket } from "@/lib/store";

/** A task just written with "Add a task", with Undo. */
type Created = { ticket: SortTicket; title: string; text: string };

const MEMBERS = PEOPLE.filter((p) => p.role === "member").map((p) => p.name);

const BUTTON = "min-h-11 rounded-field px-5 font-semibold whitespace-nowrap";
const UNDO_BUTTON = `${BUTTON} border-2 border-brand bg-card text-brand`;

export default function Plan() {
  const state = useStore();
  const [view, setView] = useState<PlanView>("Week");
  const [formOpen, setFormOpen] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // "Reset the data" takes away a task just added here, so its note and Undo go too.
  const justAdded = created?.ticket.taskId && findTask(state.tasks, created.ticket.taskId) ? created : null;

  // After a change, move the keyboard to the button that replaced the one pressed.
  const focusId = useRef<string | null>(null);
  useEffect(() => {
    if (focusId.current) document.getElementById(focusId.current)?.focus();
    focusId.current = null;
  });

  function openForm() {
    setFormOpen(true);
    setCreated(null);
  }

  function closeForm() {
    setFormOpen(false);
    focusId.current = "plan-add-a-task";
  }

  function onCreated(ticket: SortTicket, title: string, fields: NewTaskFields) {
    const text = `Added "${title}" for ${fields.owner}, due ${formatDay(fields.due)}.`;
    setFormOpen(false);
    setCreated({ ticket, title, text });
    setAnnouncement(text);
    focusId.current = "plan-undo-created";
  }

  function undoCreated() {
    if (!justAdded) return;
    newTaskActions.undo(justAdded.ticket);
    setAnnouncement(`"${justAdded.title}" is no longer in the plan.`);
    setCreated(null);
    focusId.current = "plan-add-a-task";
  }

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <PageTitle>Plan</PageTitle>
          <p className="-mt-5 text-quiet">{planHeadline(state.tasks, MEMBERS, view)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Show the plan by"
            className="flex rounded-full border border-line bg-card p-1"
          >
            {PLAN_VIEWS.map((v) => (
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
          <button
            id="plan-add-a-task"
            type="button"
            onClick={openForm}
            aria-expanded={formOpen}
            aria-controls="plan-add-task-form"
            className={`${BUTTON} bg-brand text-white hover:bg-ink`}
          >
            Add a task
          </button>
        </div>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {justAdded && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-card border border-line bg-card px-5 py-3">
          <span className="font-semibold">{justAdded.text}</span>
          <button id="plan-undo-created" type="button" onClick={undoCreated} className={UNDO_BUTTON}>
            Undo
          </button>
          {justAdded.ticket.taskId && (
            <Link
              href={`/task/${justAdded.ticket.taskId}`}
              className="inline-flex min-h-11 items-center text-brand underline underline-offset-2 hover:text-ink"
            >
              Open the task
            </Link>
          )}
        </div>
      )}

      {formOpen && (
        <div id="plan-add-task-form">
          <AddTaskForm onAdded={onCreated} onCancel={closeForm} />
        </div>
      )}

      {view !== "Month" && <Key />}

      {view === "Month" ? (
        <MonthPlan tasks={state.tasks} />
      ) : (
        <DayPlan tasks={state.tasks} days={planDays(view)} wide={view === "Sprint"} />
      )}
    </>
  );
}

/** What the colours on the task cards mean. Each card also says its label in words. */
function Key() {
  return (
    <ul aria-label="Colours on the plan" className="mt-6 flex flex-wrap gap-2">
      {LABELS.map((label) => (
        <li
          key={label}
          className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${LABEL_INFO[label].className}`}
        >
          {label}
        </li>
      ))}
      <li className="rounded-full bg-done px-2.5 py-0.5 text-[13px] font-semibold text-done-ink">
        Done
      </li>
    </ul>
  );
}

/** The name, the round badge and the plan check, at the start of each member's row. */
function Member({ name, tasks }: { name: string; tasks: Task[] }) {
  const check = planCheckLines(planCheck(tasks, name));
  return (
    <div className="flex items-start gap-3">
      <Avatar name={name} size={44} />
      <div>
        <p className="font-heading text-xl font-bold">{name}</p>
        <p className="text-quiet">{check.main}</p>
        {check.support && <p className="font-semibold text-stuck-ink">{check.support}</p>}
      </div>
    </div>
  );
}

/** One task on the plan. Opens its details. */
function TaskCard({ task, small }: { task: Task; small?: boolean }) {
  const done = task.status === "Done";
  return (
    <li>
      <Link
        href={`/task/${task.id}`}
        className={`block min-h-11 rounded-field px-3 py-2 hover:outline-2 hover:outline-ink ${planCardClass(task)}`}
      >
        <span
          className={`block font-semibold ${small ? "text-sm" : "text-[15px]"} ${done ? "line-through" : ""}`}
        >
          {task.title}
        </span>
        <span className={`block ${small ? "text-xs" : "text-sm"} opacity-90`}>
          {planCardDetail(task)}
        </span>
      </Link>
    </li>
  );
}

function TaskList({ tasks, small }: { tasks: Task[]; small?: boolean }) {
  if (tasks.length === 0) return <span className="sr-only">Nothing planned</span>;
  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((t) => (
        <TaskCard key={t.id} task={t} small={small} />
      ))}
    </ul>
  );
}

/**
 * Week and Sprint: one row per member, one column per day.
 * On a computer it is a table. On a phone each member gets a card with the days under each other.
 */
function DayPlan({ tasks, days, wide }: { tasks: Task[]; days: string[]; wide: boolean }) {
  return (
    <>
      {/* Computer: the Sprint table is wider than the page, so it scrolls inside its own box. */}
      <div
        className="mt-4 hidden overflow-x-auto lg:block"
        tabIndex={wide ? 0 : undefined}
        role={wide ? "region" : undefined}
        aria-label={wide ? "Sprint plan, scrolls sideways" : undefined}
      >
        <table
          className={`w-full table-fixed border-separate border-spacing-2 ${wide ? "min-w-[1500px]" : ""}`}
        >
          <caption className="sr-only">
            Tasks by member and day. Under each name: tasks this week and urgent support.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="w-[190px]">
                <span className="sr-only">Member</span>
              </th>
              {days.map((day) => {
                const isToday = day === TODAY;
                return (
                  <th
                    key={day}
                    scope="col"
                    aria-label={`${formatLongDay(day)}${isToday ? ", today" : ""}, ${planDayCount(tasks, MEMBERS, day)}`}
                    className={`rounded-card px-3.5 py-3 text-left align-bottom ${
                      isToday ? "bg-brand text-white" : ""
                    }`}
                  >
                    <span className={`block font-heading font-bold ${wide ? "text-base" : "text-xl"}`}>
                      {planDayText(day)}
                    </span>
                    <span
                      className={`block text-sm font-normal ${isToday ? "text-white" : "text-quiet"}`}
                    >
                      {planDayCount(tasks, MEMBERS, day)}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {MEMBERS.map((name) => (
              <tr key={name}>
                <th scope="row" className="py-2 pr-2 text-left align-top font-normal">
                  <Member name={name} tasks={tasks} />
                </th>
                {days.map((day) => (
                  <td
                    key={day}
                    className="h-[110px] rounded-card border border-line bg-card p-2 align-top"
                  >
                    <TaskList tasks={planCell(tasks, name, day)} small={wide} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phone and tablet: one card per member, with the days under each other. */}
      <ul className="mt-6 flex flex-col gap-4 lg:hidden">
        {MEMBERS.map((name) => (
          <li key={name} className="rounded-card border border-line bg-card p-5">
            <Member name={name} tasks={tasks} />
            <dl className="mt-4 flex flex-col gap-3">
              {days.map((day) => {
                const cell = planCell(tasks, name, day);
                return (
                  <div key={day} className="grid gap-2 sm:grid-cols-[120px_1fr]">
                    <dt
                      className={`text-sm font-semibold ${day === TODAY ? "text-brand" : "text-quiet"}`}
                    >
                      {planDayText(day)}
                    </dt>
                    <dd>
                      {cell.length === 0 ? (
                        <span className="text-sm text-quiet">Nothing planned</span>
                      ) : (
                        <TaskList tasks={cell} />
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Month: one row per member, one column per week, with a count in each cell. */
function MonthPlan({ tasks }: { tasks: Task[] }) {
  const weeks = monthWeeks(PLAN_MONTH);
  return (
    <>
      <div className="mt-6 hidden lg:block">
        <table className="w-full table-fixed border-separate border-spacing-2">
          <caption className="sr-only">
            Tasks by member and week. Under each name: tasks this week and urgent support.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="w-[190px]">
                <span className="sr-only">Member</span>
              </th>
              {weeks.map((week) => (
                <th
                  key={week.first}
                  scope="col"
                  className={`rounded-card px-3.5 py-3 text-left align-bottom ${
                    week.isThisWeek ? "bg-brand text-white" : ""
                  }`}
                >
                  <span className="block font-heading text-xl font-bold">{week.label}</span>
                  {week.isThisWeek && <span className="block text-sm font-normal">This week</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MEMBERS.map((name) => (
              <tr key={name}>
                <th scope="row" className="py-2 pr-2 text-left align-top font-normal">
                  <Member name={name} tasks={tasks} />
                </th>
                {weeks.map((week) => (
                  <td
                    key={week.first}
                    className="rounded-card border border-line bg-card px-4 py-3 align-top"
                  >
                    <WeekCount tasks={tasks} name={name} week={week} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-6 flex flex-col gap-4 lg:hidden">
        {MEMBERS.map((name) => (
          <li key={name} className="rounded-card border border-line bg-card p-5">
            <Member name={name} tasks={tasks} />
            <dl className="mt-4 flex flex-col gap-2">
              {weeks.map((week) => (
                <div key={week.first} className="flex flex-wrap justify-between gap-x-4">
                  <dt
                    className={`text-sm font-semibold ${week.isThisWeek ? "text-brand" : "text-quiet"}`}
                  >
                    {week.label}
                    {week.isThisWeek && ", this week"}
                  </dt>
                  <dd>
                    <WeekCount tasks={tasks} name={name} week={week} inline />
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function WeekCount({
  tasks,
  name,
  week,
  inline,
}: {
  tasks: Task[];
  name: string;
  week: PlanWeek;
  inline?: boolean;
}) {
  const text = planWeekText(planWeekCount(tasks, name, week));
  const empty = text.empty;
  if (inline) {
    return (
      <span className={empty ? "text-sm text-quiet" : "font-semibold"}>
        {text.main}
        {text.support && <span className="text-stuck-ink"> {text.support}</span>}
      </span>
    );
  }
  return (
    <>
      <span className={`block ${empty ? "text-sm text-quiet" : "font-heading text-2xl font-bold"}`}>
        {text.main}
      </span>
      {text.support && <span className="block text-sm font-semibold text-stuck-ink">{text.support}</span>}
    </>
  );
}
