"use client";

import { useState } from "react";
import { actions } from "@/lib/store";

export default function Footer() {
  // A short note after a click, so the user knows the link worked.
  const [note, setNote] = useState("");

  const links = [
    {
      label: "Reset the data",
      run: actions.resetData,
      note: "The sample data is back to the start.",
    },
    {
      label: "Show an empty screen",
      run: actions.showEmpty,
      note: "Empty screen is on. Reset the data to turn it off.",
    },
    {
      label: "Show an error",
      run: actions.showError,
      note: "Error banners are on. Press Try again on them to turn them off.",
    },
  ];

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-5 py-6 text-sm text-quiet md:flex-row md:flex-wrap md:items-center md:gap-x-6 md:px-14">
        <p>Demo with sample data. Today is set to 15 December 2026.</p>
        <ul className="flex flex-wrap gap-x-4">
          {links.map((link) => (
            <li key={link.label}>
              <button
                type="button"
                onClick={() => {
                  link.run();
                  setNote(link.note);
                }}
                className="min-h-11 underline underline-offset-2 hover:text-brand"
              >
                {link.label}
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="font-semibold text-ink">
          {note}
        </p>
      </div>
    </footer>
  );
}
