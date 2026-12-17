import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "Task details" };

export default function Page() {
  return <PageTitle>Task details</PageTitle>;
}
