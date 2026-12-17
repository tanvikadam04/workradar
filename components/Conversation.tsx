"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import { canDeleteComment, newestFirst, type Comment, type Task } from "@/lib/rules";
import { taskActions, type UndoTicket } from "@/lib/store";

/** The id of a task's comment box, so a button elsewhere can move the keyboard into it. */
export function commentBoxId(taskId: string): string {
  return `comment-box-${taskId}`;
}

type Deleted = { index: number; ticket: UndoTicket };

type Row = { kind: "comment"; comment: Comment; index: number } | { kind: "deleted" };

/**
 * One task's comments with a box to add one. Shared by every screen that shows comments.
 * People can delete only their own comments; "Comment deleted" offers Undo until the user leaves.
 */
export default function Conversation({
  task,
  viewer,
  compact = false,
}: {
  task: Task;
  viewer: string;
  /** Smaller spacing, for use inside a table row. */
  compact?: boolean;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [deleted, setDeleted] = useState<Deleted | null>(null);
  // After Delete or Undo, move the keyboard to the button that replaced the one pressed.
  const focusId = useRef<string | null>(null);

  useEffect(() => {
    if (!focusId.current) return;
    document.getElementById(focusId.current)?.focus();
    focusId.current = null;
  });

  const pad = compact ? "px-4" : "px-5 lg:px-6";
  const line = "border-t border-line";
  const boxId = commentBoxId(task.id);
  const errorId = `${boxId}-error`;
  const undoId = `${boxId}-undo`;
  const deleteId = (index: number) => `${boxId}-delete-${index}`;

  // Put "Comment deleted" where the comment was in saved order, then show the newest first.
  // Undo puts the comment back in that same place.
  const saved: Row[] = task.comments.map((comment, index) => ({ kind: "comment", comment, index }));
  if (deleted) saved.splice(Math.min(deleted.index, saved.length), 0, { kind: "deleted" });
  const rows = newestFirst(saved);

  function post(event: React.FormEvent) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) {
      setError("Write a comment first.");
      setNote("");
      return;
    }
    taskActions.addComment(task.id, clean);
    setText("");
    setError("");
    setNote("Comment posted.");
  }

  function remove(index: number) {
    const ticket = taskActions.deleteComment(task.id, index);
    if (!ticket) return;
    setDeleted({ index, ticket });
    setNote("Comment deleted.");
    focusId.current = undoId;
  }

  function undoDelete() {
    if (!deleted) return;
    taskActions.undo(deleted.ticket);
    focusId.current = deleteId(deleted.index);
    setDeleted(null);
    setNote("Comment put back.");
  }

  return (
    <div>
      <form onSubmit={post} className={`${compact ? "" : "border-t border-line"} ${pad} py-4`}>
        <label htmlFor={boxId} className="block font-semibold">
          Add a comment<span className="sr-only"> to &ldquo;{task.title}&rdquo;</span>
        </label>
        <textarea
          id={boxId}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setNote("");
          }}
          rows={compact ? 2 : 3}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-2 block w-full rounded-field border border-field bg-card px-3 py-2"
        />
        <p id={errorId} role="alert" className="mt-1 text-sm font-semibold text-stuck-ink">
          {error}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="min-h-11 rounded-field border border-field bg-card px-5 font-semibold hover:border-brand"
          >
            Post comment
          </button>
          <span role="status" className="text-sm font-semibold">
            {note}
          </span>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className={`${line} ${pad} py-4 text-quiet`}>No comments yet.</p>
      ) : (
        <ul>
          {rows.map((row) =>
            row.kind === "deleted" ? (
              <li key="deleted" className={`flex flex-wrap items-center gap-3 ${line} ${pad} py-3`}>
                <span className="font-semibold text-quiet">Comment deleted</span>
                <button
                  id={undoId}
                  type="button"
                  onClick={undoDelete}
                  className="min-h-11 rounded-field border border-brand bg-card px-3.5 font-semibold text-brand"
                >
                  Undo
                </button>
              </li>
            ) : (
              <li key={row.index} className={`flex gap-3 ${line} ${pad} py-4`}>
                <Avatar name={row.comment.by} size={32} />
                <div className="min-w-0 flex-1">
                  <p>
                    <span className="font-semibold">{row.comment.by}</span>{" "}
                    <span className="text-sm text-quiet">{row.comment.at}</span>
                  </p>
                  <p className="break-words">{row.comment.text}</p>
                </div>
                {canDeleteComment(row.comment, viewer) && (
                  <button
                    id={deleteId(row.index)}
                    type="button"
                    onClick={() => remove(row.index)}
                    aria-label={`Delete your comment from ${row.comment.at}`}
                    className="min-h-11 shrink-0 self-start rounded-field px-3 text-sm font-semibold text-quiet underline underline-offset-2 hover:text-stuck-ink"
                  >
                    Delete
                  </button>
                )}
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
