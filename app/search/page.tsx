import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "Search" };

export default function Page() {
  return <PageTitle>Search</PageTitle>;
}
