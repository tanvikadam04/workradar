import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "Today" };

export default function Page() {
  return <PageTitle>Today</PageTitle>;
}
