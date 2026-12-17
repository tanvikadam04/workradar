"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Open and close a small pop-up under a button.
 * It closes on Escape, on a click outside, and when the keyboard leaves it.
 */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  /** Close and put the keyboard back on the button. */
  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  /** Put on the wrapper: closes when Tab moves out of it. */
  function onBlur(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }

  return { open, setOpen, close, wrapRef, buttonRef, onBlur };
}

/** Where the pop-up sits: under the button's left edge, or its right edge. */
export type Align = "start" | "end" | "end-on-phone";

export function alignClass(align: Align): string {
  if (align === "end") return "right-0";
  if (align === "end-on-phone") return "right-0 lg:right-auto lg:left-0";
  return "left-0";
}

/** The look shared by every picker button: a field with a small arrow. */
export const FIELD_BUTTON =
  "flex h-[46px] w-full items-center gap-2 rounded-field border border-field bg-card px-3 text-left text-[15px] hover:border-brand";
