"use client";

import { isSummaryOutOfDate } from "@/lib/rules";
import { summaryActions, useStore, useSummaryWriting } from "@/lib/store";

/**
 * A small note beside a saved AI summary when tasks have changed since it was written.
 * The AI is only asked again when the user presses "Write it again".
 */
export default function SummaryOutOfDate() {
  const state = useStore();
  const writing = useSummaryWriting();
  if (writing || !isSummaryOutOfDate(state.summary, state.tasks, state.newTasks)) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-field bg-warn px-4 py-2">
      <p className="text-sm">
        <span aria-hidden="true">⚠ </span>
        Tasks have changed since this was written.
      </p>
      <button
        type="button"
        onClick={() => summaryActions.writeAgain()}
        className="min-h-11 rounded-field border-2 border-field bg-card px-4 text-sm font-semibold whitespace-nowrap hover:border-brand"
      >
        Write it again
      </button>
    </div>
  );
}
