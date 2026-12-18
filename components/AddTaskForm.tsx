"use client";

import { useEffect, useRef, useState } from "react";
import DatePicker from "@/components/pickers/DatePicker";
import LabelPicker from "@/components/pickers/LabelPicker";
import OwnerPicker from "@/components/pickers/OwnerPicker";
import TypePicker from "@/components/pickers/TypePicker";
import { cleanTitle, newTaskDefaults, TITLE_MAX_LENGTH } from "@/lib/rules";
import { newTaskActions, PEOPLE, type NewTaskFields, type SortTicket } from "@/lib/store";

const MEMBERS = PEOPLE.filter((p) => p.role === "member").map((p) => p.name);

/**
 * "Add a task": a small form with a title, owner, due date, label and type.
 * The task goes straight into the plan. A shared part, so another screen can use it later.
 */
export default function AddTaskForm({
  onAdded,
  onCancel,
}: {
  onAdded: (ticket: SortTicket, title: string, fields: NewTaskFields) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [fields, setFields] = useState<NewTaskFields>(() => newTaskDefaults(MEMBERS));
  const [error, setError] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);

  // Start typing straight away.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  function change(patch: Partial<NewTaskFields>) {
    setFields((f) => ({ ...f, ...patch }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = cleanTitle(title);
    if (!clean) {
      setError("Write a title for the task.");
      titleRef.current?.focus();
      return;
    }
    onAdded(newTaskActions.create(clean, fields), clean, fields);
  }

  const label = "mb-1 block text-sm font-semibold text-quiet";

  return (
    <section
      aria-labelledby="add-task-title"
      className="mt-6 rounded-card border border-line bg-card p-5 lg:p-6"
    >
      <h2 id="add-task-title" className="font-heading text-2xl font-bold">
        Add a task
      </h2>
      <form onSubmit={submit} noValidate className="mt-4">
        <label htmlFor="add-task-name" className={label}>
          Title
        </label>
        <input
          id="add-task-name"
          ref={titleRef}
          value={title}
          maxLength={TITLE_MAX_LENGTH}
          onChange={(event) => {
            setTitle(event.target.value);
            if (error) setError("");
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "add-task-error" : undefined}
          placeholder="For example: Call the printer about the new menus"
          className={`h-[46px] w-full rounded-field border bg-card px-3 placeholder:text-quiet/70 ${
            error ? "border-2 border-immediate" : "border-field"
          }`}
        />
        <p id="add-task-error" className="mt-1 min-h-5 text-sm font-semibold text-immediate">
          {error && (
            <>
              <span aria-hidden="true">! </span>
              {error}
            </>
          )}
        </p>

        <div className="mt-2 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <span className={label}>Owner</span>
            <OwnerPicker label="Owner" value={fields.owner} onChange={(owner) => change({ owner })} />
          </div>
          <div>
            <span className={label}>Due date</span>
            <DatePicker
              label="Due date"
              value={fields.due}
              owner={fields.owner}
              onChange={(due) => change({ due })}
            />
          </div>
          <div>
            <span className={label}>Label</span>
            <LabelPicker label="Label" value={fields.label} onChange={(l) => change({ label: l })} />
          </div>
          <div>
            <span className={label}>Type</span>
            <TypePicker
              label="Type"
              value={fields.type}
              align="end-on-phone"
              onChange={(type) => change({ type })}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            className="min-h-11 rounded-field bg-brand px-5 font-semibold text-white hover:bg-ink"
          >
            Add to the plan
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-field border-2 border-field bg-card px-5 font-semibold hover:border-brand"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
