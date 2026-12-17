"use client";

import { LabelPill } from "@/components/Pills";
import { LABEL_INFO, LABELS, type Label } from "@/lib/rules";
import ListPicker from "./ListPicker";
import type { Align } from "./usePopover";

/** Choose "How soon?": Immediate, Urgent, Important or Can wait, each with its meaning. */
export default function LabelPicker({
  value,
  onChange,
  label,
  align,
}: {
  value: Label;
  onChange: (value: Label) => void;
  label: string;
  align?: Align;
}) {
  return (
    <ListPicker
      label={`${label}: ${value}`}
      value={value}
      onChange={onChange}
      align={align}
      options={LABELS.map((name) => ({
        value: name,
        content: (
          <span className="flex flex-col items-start gap-1">
            <LabelPill label={name} />
            <span className="text-sm text-quiet">{LABEL_INFO[name].meaning}</span>
          </span>
        ),
      }))}
    >
      <LabelPill label={value} />
    </ListPicker>
  );
}
