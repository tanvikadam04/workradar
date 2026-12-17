"use client";

import { useEffect, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  calendarDays,
  countOpenTasksOn,
  DATE_SHORTCUTS,
  formatDay,
  formatLongDay,
  formatMonth,
  isPast,
  TODAY,
} from "@/lib/rules";
import { useStore } from "@/lib/store";
import { alignClass, FIELD_BUTTON, usePopover, type Align } from "./usePopover";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * A due date button that opens a calendar.
 * Shortcuts: Today, Tomorrow, This Friday, Next Monday.
 * Under each day: how many open tasks the owner has, or "free". Days before today can't be picked.
 */
export default function DatePicker({
  value,
  onChange,
  owner,
  label,
  align,
}: {
  value: string;
  onChange: (date: string) => void;
  /** Whose tasks to count under each day. */
  owner: string;
  label: string;
  align?: Align;
}) {
  const { tasks } = useStore();
  const { open, setOpen, close, wrapRef, buttonRef, onBlur } = usePopover();
  const [month, setMonth] = useState(value.slice(0, 7));
  const [focusDay, setFocusDay] = useState(value);
  const dayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Keep the keyboard on the day being moved to.
  useEffect(() => {
    if (open) dayRefs.current[focusDay]?.focus();
  }, [open, focusDay]);

  function openCalendar() {
    const start = isPast(value) ? TODAY : value;
    setMonth(start.slice(0, 7));
    setFocusDay(start);
    setOpen(true);
  }

  function choose(date: string) {
    close();
    if (date !== value) onChange(date);
  }

  function moveFocus(days: number) {
    const next = addDays(focusDay, days);
    if (isPast(next)) return;
    setMonth(next.slice(0, 7));
    setFocusDay(next);
  }

  function onDayKeyDown(event: React.KeyboardEvent) {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in moves) {
      event.preventDefault();
      moveFocus(moves[event.key]);
    }
  }

  function countText(day: string) {
    const count = countOpenTasksOn(tasks, owner, day);
    if (count === 0) return "free";
    return `${count} ${count === 1 ? "task" : "tasks"}`;
  }

  const days = calendarDays(month);
  // Only one day can be reached with Tab; arrow keys move between days.
  const pickable = days.filter((d): d is string => d !== null && !isPast(d));
  const tabDay = pickable.includes(focusDay) ? focusDay : pickable[0];
  const canGoBack = month > TODAY.slice(0, 7);

  return (
    <div ref={wrapRef} onBlur={onBlur} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${formatLongDay(value)}`}
        onClick={() => (open ? close() : openCalendar())}
        className={FIELD_BUTTON}
      >
        <span className="flex-1 whitespace-nowrap">{formatDay(value)}</span>
        <CalendarIcon />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={`absolute top-full z-30 mt-2 w-[344px] max-w-[calc(100vw-2.5rem)] rounded-field border border-line bg-card p-3 shadow-lg ${alignClass(align ?? "start")}`}
        >
          <div className="grid grid-cols-2 gap-2">
            {DATE_SHORTCUTS.map((shortcut) => (
              <button
                key={shortcut.label}
                type="button"
                onClick={() => choose(shortcut.date)}
                aria-pressed={shortcut.date === value}
                className={`flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 py-1 text-left text-sm ${
                  shortcut.date === value
                    ? "border-brand bg-important/40 font-semibold"
                    : "border-line hover:border-brand"
                }`}
              >
                <span className="font-semibold">{shortcut.label}</span>
                <span className="text-xs text-quiet">{formatDay(shortcut.date)}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, -1))}
              disabled={!canGoBack}
              aria-label="Previous month"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-page disabled:opacity-30"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <p aria-live="polite" className="font-semibold">
              {formatMonth(month)}
            </p>
            <button
              type="button"
              onClick={() => setMonth(addMonths(month, 1))}
              aria-label="Next month"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-page"
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>

          <div className="mt-1 grid grid-cols-7 gap-0.5 text-center">
            {WEEKDAYS.map((day) => (
              <span key={day} aria-hidden="true" className="py-1 text-xs font-semibold text-quiet">
                {day}
              </span>
            ))}
            {days.map((day, index) => {
              if (!day) return <span key={`blank-${index}`} />;
              const past = isPast(day);
              const chosen = day === value;
              const extra = [chosen && "chosen", day === TODAY && "today"].filter(Boolean);
              return (
                <button
                  key={day}
                  ref={(el) => {
                    dayRefs.current[day] = el;
                  }}
                  type="button"
                  disabled={past}
                  tabIndex={day === tabDay ? 0 : -1}
                  onClick={() => choose(day)}
                  onKeyDown={onDayKeyDown}
                  onFocus={() => setFocusDay(day)}
                  aria-label={
                    past
                      ? `${formatLongDay(day)}, can't be picked`
                      : [formatLongDay(day), countText(day), ...extra].join(", ")
                  }
                  className={`flex h-12 flex-col items-center justify-center rounded-lg leading-tight ${
                    chosen
                      ? "bg-brand text-white"
                      : past
                        ? "text-quiet/40"
                        : "hover:bg-page"
                  } ${day === TODAY && !chosen ? "ring-1 ring-ink" : ""}`}
                >
                  <span className="text-[15px] font-semibold">{Number(day.slice(8))}</span>
                  {!past && (
                    <span className={`text-[10px] ${chosen ? "text-white" : "text-quiet"}`}>
                      {countText(day)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-2 px-1 text-sm text-quiet">
            Small text shows how many tasks {owner} has that day.
          </p>
        </div>
      )}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="shrink-0 text-quiet"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}
