import type { Metadata } from "next";
import PriorityFeed from "@/components/PriorityFeed";

export const metadata: Metadata = { title: "Priority feed" };

export default function Page() {
  return <PriorityFeed />;
}
