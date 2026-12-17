import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "Priority feed" };

export default function Page() {
  return <PageTitle>Priority feed</PageTitle>;
}
