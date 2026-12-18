import type { Metadata } from "next";
import Plan from "@/components/Plan";

export const metadata: Metadata = { title: "Plan" };

export default function Page() {
  return <Plan />;
}
