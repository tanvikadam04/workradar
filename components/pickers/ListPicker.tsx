"use client";

import { useEffect, useRef, useState } from "react";
import { alignClass, FIELD_BUTTON, usePopover, type Align } from "./usePopover";

export type PickerOption<T extends string> = {
  value: T;
  /** What the option looks like in the list. */
  content: React.ReactNode;
};

type Props<T extends string> = {
  /** Read out to screen readers, e.g. `Owner of "Fix the login"`. */
  label: string;
  value: T;
  options: PickerOption<T>[];
  onChange: (value: T) => void;
  /** What the closed button shows. */
  children: React.ReactNode;
  align?: Align;
};

/**
 * A button that opens a short list. Used for owner, label, status, type and release.
 * Never a plain browser dropdown. Works with arrow keys, Home, End, Enter and Escape.
 */
export default function ListPicker<T extends string>({
  label,
  value,
  options,
  onChange,
  children,
  align = "start",
}: Props<T>) {
  const { open, setOpen, close, wrapRef, buttonRef, onBlur } = usePopover();
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const [active, setActive] = useState(selectedIndex);
  const optionRefs = useRef<(HTMLLIElement | null)[]>([]);

  // Move the keyboard onto the active option whenever it changes while open.
  useEffect(() => {
    if (open) optionRefs.current[active]?.focus();
  }, [open, active]);

  function openList() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(next: T) {
    close();
    if (next !== value) onChange(next);
  }

  function onListKeyDown(event: React.KeyboardEvent) {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(options[active].value);
    }
  }

  return (
    <div ref={wrapRef} onBlur={onBlur} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openList();
          }
        }}
        className={FIELD_BUTTON}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{children}</span>
        <Chevron />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          onKeyDown={onListKeyDown}
          className={`absolute top-full z-30 mt-2 w-max max-w-[calc(100vw-2.5rem)] min-w-full rounded-field border border-line bg-card p-1 shadow-lg ${alignClass(align)}`}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <li
                key={option.value}
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                role="option"
                aria-selected={selected}
                tabIndex={index === active ? 0 : -1}
                onClick={() => choose(option.value)}
                onMouseEnter={() => setActive(index)}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 ${
                  index === active ? "bg-page" : ""
                }`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">{option.content}</span>
                {/* A tick, not only a colour, shows which one is chosen. */}
                <span aria-hidden="true" className="w-4 text-brand">
                  {selected ? "✓" : ""}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="shrink-0 text-quiet"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
