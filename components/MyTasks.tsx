"use client";

import { useState } from "react";
import Conversation from "@/components/Conversation";
import PageTitle from "@/components/PageTitle";
import { LabelPill } from "@/components/Pills";
import StatusPicker from "@/components/pickers/StatusPicker";
import {
  commentsButtonText,
  countComments,
  countMyOpen,
  dueDayText,
  formatLongDay,
  MEMBER,
  myTasks,
  openTasksText,
  releaseText,
  statusSourceText,
  teamPlan,
  typeSourceRelease,
  waitingQuestion,
  type Status,
  type Task,
} from "@/lib/rules";
import { PEOPLE, taskActions, useStore } from "@/lib/store";

const MANAGER = PEOPLE.find((p) => p.role === "manager")?.name ?? "your manager";

/**
 * The member view: Ravi's own open tasks, where he can change the status and comment,
 * then the Team plan, with only the title, due date and release of everyone else's tasks.
 */
export default function MyTasks() {
  const state = useStore();
  // Tasks whose status was changed here stay in place, even when Done, until the user leaves.
  const [changedIds, setChangedIds] = useState<string[]>([]);
  // Tasks whose conversation is open under their row.
  const [openComments, setOpenComments] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const mine = myTasks(state.tasks, MEMBER, changedIds);
  const openCount = countMyOpen(state.tasks, MEMBER);
  const team = teamPlan(state.tasks, MEMBER);

  function changeStatus(task: Task, status: Status) {
    taskActions.setStatus(task.id, status);
    setChangedIds((ids) => (ids.includes(task.id) ? ids : [...ids, task.id]));
    const question = waitingQuestion(status);
    setAnnouncement(`"${task.title}" is now ${status}.${question ? ` ${question}` : ""}`);
  }

  function toggleComments(task: Task) {
    setOpenComments((ids) =>
      ids.includes(task.id) ? ids.filter((id) => id !== task.id) : [...ids, task.id],
    );
  }

  return (
    <>
      <PageTitle>My tasks</PageTitle>
      <p className="-mt-5 text-quiet">
        {openTasksText(openCount)}. Change the status or add a comment, and {MANAGER} will see it.
      </p>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <section aria-label="My open tasks" className="mt-8 rounded-card border border-line bg-card">
        {mine.length === 0 ? (
          <p className="px-6 py-5 text-quiet">You have no open tasks. Nice work.</p>
        ) : (
          <table className="w-full border-collapse max-lg:block">
            <thead className="bg-headrow max-lg:hidden">
              <tr>
                <Head className="rounded-tl-card pl-6">Task</Head>
                <Head className="w-[130px]">Due</Head>
                <Head className="w-[130px]">Label</Head>
                <Head className="w-[200px]">Status</Head>
                <Head className="w-[170px] rounded-tr-card pr-6">Comments</Head>
              </tr>
            </thead>
            <tbody className="max-lg:block">
              {mine.map((task, index) => (
                <MyTaskRow
                  key={task.id}
                  task={task}
                  first={index === 0}
                  viewer={state.viewer}
                  onStatus={(status) => changeStatus(task, status)}
                  commentsOpen={openComments.includes(task.id)}
                  onToggleComments={() => toggleComments(task)}
                />
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* "Team plan" in Ravi's menu jumps here. */}
      <section
        aria-labelledby="team-plan"
        className="mt-8 scroll-mt-6 rounded-card border border-line bg-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-5 lg:px-6">
          <h2 id="team-plan" className="scroll-mt-6 font-heading text-2xl font-bold">
            Team plan
          </h2>
          <p className="text-[15px] text-quiet">Coming up for the rest of the team</p>
        </div>
        {team.length === 0 ? (
          <p className="border-t border-line px-5 py-5 text-quiet lg:px-6">
            Nothing is coming up for the rest of the team.
          </p>
        ) : (
          <table className="w-full border-collapse">
            <thead className="bg-headrow">
              <tr>
                <Head className="pl-5 lg:pl-6">Task</Head>
                <Head className="w-[105px] lg:w-[320px]">Due</Head>
                <Head className="w-[80px] pr-5 lg:w-[240px] lg:pr-6">Release</Head>
              </tr>
            </thead>
            <tbody>
              {team.map((task) => (
                <tr key={task.id} className="border-t border-line">
                  <td className="py-3 pr-3 pl-5 font-semibold break-words lg:pl-6">{task.title}</td>
                  <td className="px-3 py-3">
                    <span aria-hidden="true">{dueDayText(task.due)}</span>
                    <span className="sr-only">{formatLongDay(task.due)}</span>
                  </td>
                  <td className="py-3 pr-5 pl-3 lg:pr-6">{releaseText(task.release)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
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

/** One of Ravi's tasks. On a computer, a table row. On a phone, a small card. */
function MyTaskRow({
  task,
  first,
  viewer,
  onStatus,
  commentsOpen,
  onToggleComments,
}: {
  task: Task;
  first: boolean;
  viewer: string;
  onStatus: (status: Status) => void;
  commentsOpen: boolean;
  onToggleComments: () => void;
}) {
  const cell = "px-3 py-3 align-middle max-lg:p-0";
  const phoneLabel = "mb-1 block text-sm font-semibold text-quiet lg:hidden";
  const question = waitingQuestion(task.status);
  const count = countComments(task);
  const conversationId = `conversation-${task.id}`;

  return (
    <>
      <tr
        className={`${first ? "" : "border-t"} border-line max-lg:grid max-lg:grid-cols-2 max-lg:gap-3 max-lg:px-5 max-lg:py-4 lg:border-t`}
      >
        <td className={`${cell} pl-6 max-lg:col-span-2 max-lg:pl-0`}>
          <p className="font-semibold break-words">{task.title}</p>
          <p className="text-sm text-quiet">{typeSourceRelease(task)}</p>
        </td>

        <td className={cell}>
          <span className={phoneLabel}>Due</span>
          <span aria-hidden="true">{dueDayText(task.due)}</span>
          <span className="sr-only">{formatLongDay(task.due)}</span>
        </td>

        <td className={cell}>
          <span className={phoneLabel}>Label</span>
          <LabelPill label={task.label} />
        </td>

        <td className={`${cell} max-lg:col-span-2`}>
          <span className={phoneLabel}>Status</span>
          <StatusPicker
            label={`Status of "${task.title}"`}
            value={task.status}
            onChange={onStatus}
          />
          <span className="mt-0.5 block pl-1 text-sm text-quiet">
            {statusSourceText(task, viewer)}
          </span>
        </td>

        <td className={`${cell} pr-6 max-lg:col-span-2 max-lg:pr-0`}>
          <span className={phoneLabel}>Comments</span>
          <button
            type="button"
            onClick={onToggleComments}
            aria-expanded={commentsOpen}
            aria-controls={conversationId}
            aria-label={`${commentsButtonText(count)} on "${task.title}"`}
            className={`min-h-11 w-full rounded-field border bg-card px-4 font-semibold whitespace-nowrap hover:border-brand ${
              commentsOpen ? "border-brand text-brand" : "border-field"
            }`}
          >
            {commentsButtonText(count)}
          </button>
        </td>
      </tr>

      {/* Stuck tasks ask why, so the manager can see it on Today. */}
      {question && (
        <tr className="max-lg:block">
          <td colSpan={5} className="px-6 pb-4 max-lg:block max-lg:px-5">
            {/* A new status asks a new question, so the box starts again. */}
            <WaitingBox key={task.status} task={task} question={question} />
          </td>
        </tr>
      )}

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

/** "What or who are you waiting for?" with a box for the answer. */
function WaitingBox({ task, question }: { task: Task; question: string }) {
  const [text, setText] = useState(task.waitingFor ?? "");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const boxId = `waiting-${task.id}`;
  const errorId = `${boxId}-error`;

  function save(event: React.FormEvent) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) {
      setError("Write an answer first.");
      setNote("");
      return;
    }
    if (clean !== task.waitingFor) taskActions.setWaitingFor(task.id, clean);
    setText(clean);
    setError("");
    setNote(`Saved. ${MANAGER} will see it on Today.`);
  }

  return (
    <form
      onSubmit={save}
      className="flex flex-col gap-2 rounded-field bg-stuck px-4 py-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-4"
    >
      <label htmlFor={boxId} className="font-semibold text-stuck-ink">
        {question}
        <span className="sr-only"> For &ldquo;{task.title}&rdquo;</span>
      </label>
      <div className="flex min-w-0 flex-1 gap-2">
        <input
          id={boxId}
          type="text"
          value={text}
          maxLength={200}
          onChange={(event) => {
            setText(event.target.value);
            setNote("");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-[46px] min-w-0 flex-1 rounded-field border border-field bg-card px-3"
        />
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-field bg-brand px-5 font-semibold text-white"
        >
          Save
        </button>
      </div>
      <p id={errorId} role="alert" className="w-full text-sm font-semibold text-stuck-ink empty:hidden">
        {error}
      </p>
      <p role="status" className="w-full text-sm font-semibold text-stuck-ink empty:hidden">
        {note}
      </p>
    </form>
  );
}
