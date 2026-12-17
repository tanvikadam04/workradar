"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { actions } from "@/lib/store";

export default function Footer() {
  const router = useRouter();
  // A short note after a click, so the user knows the link worked.
  const [note, setNote] = useState("");

  // `goTo` opens the screen that shows the change, so the user sees it straight away.
  const links: { label: string; run: () => void; note: string; goTo?: string }[] = [
    {
      label: "Reset the data",
      run: actions.resetData,
      note: "The sample data is back to the start.",
    },
    {
      label: "Show an empty screen",
      run: actions.showEmpty,
      note: "All new tasks are sorted. Reset the data to bring them back.",
      goTo: "/new",
    },
    {
      label: "Show an error",
      run: actions.showError,
      note: "Two error banners are on Today. Press Try again to remove them.",
      goTo: "/",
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
                  if (link.goTo) router.push(link.goTo);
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
