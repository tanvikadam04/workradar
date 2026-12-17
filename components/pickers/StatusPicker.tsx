"use client";

import { StatusPill } from "@/components/Pills";
import { STATUSES, type Status } from "@/lib/rules";
import ListPicker from "./ListPicker";
import type { Align } from "./usePopover";

/** Choose a status. Pass `choices` to offer only some of them. */
export default function StatusPicker({
  value,
  onChange,
  label,
  align,
  choices = STATUSES,
}: {
  value: Status;
  onChange: (value: Status) => void;
  label: string;
  align?: Align;
  choices?: readonly Status[];
}) {
  return (
    <ListPicker
      label={`${label}: ${value}`}
      value={value}
      onChange={onChange}
      align={align}
      options={choices.map((status) => ({ value: status, content: <StatusPill status={status} /> }))}
    >
      <StatusPill status={value} />
    </ListPicker>
  );
}
