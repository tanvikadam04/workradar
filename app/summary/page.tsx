import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "Summary" };

export default function Page() {
  return <PageTitle>Summary</PageTitle>;
}
