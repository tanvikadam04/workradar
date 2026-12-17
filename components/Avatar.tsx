import { PEOPLE } from "@/lib/store";

/** A small round badge with the person's first letter. The name is always shown next to it. */
export default function Avatar({ name, size = 24 }: { name: string; size?: number }) {
  const color = PEOPLE.find((p) => p.name === name)?.color ?? "#E5E7EF";
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-ink"
      style={{ width: size, height: size, backgroundColor: color }}
    >
      {name === "AI" ? "AI" : name[0]}
    </span>
  );
}
