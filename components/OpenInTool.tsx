"use client";

import { useState } from "react";
import { toolInSentence, type Tool } from "@/lib/rules";

/** "Open in Slack" and similar. The demo isn't connected, so it shows a small message instead. */
export default function OpenInTool({ tool }: { tool: Tool }) {
  const [showNote, setShowNote] = useState(false);
  const name = toolInSentence(tool);

  return (
    <>
      <button
        type="button"
        onClick={() => setShowNote(true)}
        className="inline-flex min-h-11 items-center gap-1 text-brand underline underline-offset-2 hover:text-ink"
      >
        Open in {name}
        <svg
          aria-hidden="true"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </svg>
      </button>
      <span role="status" className="text-sm font-semibold text-ink">
        {showNote && `This demo isn't connected to ${name}.`}
      </span>
    </>
  );
}
