import type { Metadata } from "next";
import TaskDetails from "@/components/TaskDetails";

export const metadata: Metadata = { title: "Task details" };

export default async function Page(props: PageProps<"/task/[id]">) {
  const { id } = await props.params;
  return <TaskDetails id={id} />;
}
