import type { Metadata } from "next";
import CloseDay from "@/components/CloseDay";

export const metadata: Metadata = { title: "Close the day" };

export default function Page() {
  return <CloseDay />;
}
