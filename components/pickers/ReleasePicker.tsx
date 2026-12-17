"use client";

import { RELEASES, type Release } from "@/lib/rules";
import ListPicker from "./ListPicker";
import type { Align } from "./usePopover";

type Choice = Release | "None";

/** Choose a release: None, v2.1 or v2.2. "None" is saved as `null`. */
export default function ReleasePicker({
  value,
  onChange,
  label,
  align,
}: {
  value: Release | null;
  onChange: (value: Release | null) => void;
  label: string;
  align?: Align;
}) {
  const shown: Choice = value ?? "None";
  const choices: Choice[] = ["None", ...RELEASES];
  return (
    <ListPicker
      label={`${label}: ${shown}`}
      value={shown}
      onChange={(choice) => onChange(choice === "None" ? null : choice)}
      align={align}
      options={choices.map((choice) => ({ value: choice, content: choice }))}
    >
      <span className="truncate">{shown}</span>
    </ListPicker>
  );
}
