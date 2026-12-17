"use client";

import { TYPES, type TaskType } from "@/lib/rules";
import ListPicker from "./ListPicker";
import type { Align } from "./usePopover";

/** Choose a type: Bug, Client request, Change request, Approval, Follow-up or Routine. */
export default function TypePicker({
  value,
  onChange,
  label,
  align,
}: {
  value: TaskType;
  onChange: (value: TaskType) => void;
  label: string;
  align?: Align;
}) {
  return (
    <ListPicker
      label={`${label}: ${value}`}
      value={value}
      onChange={onChange}
      align={align}
      options={TYPES.map((type) => ({ value: type, content: type }))}
    >
      <span className="truncate">{value}</span>
    </ListPicker>
  );
}
