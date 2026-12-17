import { LABEL_INFO, STATUS_CLASS, type Label, type Status } from "@/lib/rules";

/** A label tag ("Immediate", "Urgent" …). The word is always shown, so meaning never relies on colour. */
export function LabelPill({ label, size = "small" }: { label: Label; size?: "small" | "large" }) {
  const sizing =
    size === "large" ? "px-3.5 py-1 text-lg font-bold" : "px-2.5 py-0.5 text-[13px] font-semibold";
  return (
    <span
      className={`inline-flex items-center rounded-full whitespace-nowrap ${sizing} ${LABEL_INFO[label].className}`}
    >
      {label}
    </span>
  );
}

/** A status tag ("Stuck", "Done" …). */
export function StatusPill({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ${STATUS_CLASS[status]}`}
    >
      {status}
    </span>
  );
}
