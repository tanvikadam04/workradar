"use client";

import Avatar from "@/components/Avatar";
import { planCheck, planCheckText } from "@/lib/rules";
import { PEOPLE, useStore } from "@/lib/store";
import ListPicker from "./ListPicker";
import type { Align } from "./usePopover";

const MEMBERS = PEOPLE.filter((p) => p.role === "member").map((p) => p.name);

/** Choose an owner. Each name shows its plan check, e.g. "9 tasks this week + 2 urgent support". */
export default function OwnerPicker({
  value,
  onChange,
  label,
  align,
}: {
  value: string;
  onChange: (owner: string) => void;
  label: string;
  align?: Align;
}) {
  const { tasks } = useStore();

  return (
    <ListPicker
      label={`${label}: ${value}`}
      value={value}
      onChange={onChange}
      align={align}
      options={MEMBERS.map((name) => ({
        value: name,
        content: (
          <>
            <Avatar name={name} />
            <span className="flex flex-col">
              <span className="font-semibold">{name}</span>
              <span className="text-sm text-quiet">{planCheckText(planCheck(tasks, name))}</span>
            </span>
          </>
        ),
      }))}
    >
      <Avatar name={value} />
      <span className="truncate">{value}</span>
    </ListPicker>
  );
}
