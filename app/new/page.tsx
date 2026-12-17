import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "New tasks" };

export default function Page() {
  return <PageTitle>New tasks</PageTitle>;
}
