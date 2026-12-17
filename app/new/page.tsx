import type { Metadata } from "next";
import NewTasks from "@/components/NewTasks";

export const metadata: Metadata = { title: "New tasks" };

export default function Page() {
  return <NewTasks />;
}
