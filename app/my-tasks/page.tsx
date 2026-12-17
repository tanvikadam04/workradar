import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = { title: "My tasks" };

export default function Page() {
  return (
    <>
      <PageTitle>My tasks</PageTitle>
      {/* "Team plan" in Ravi's menu jumps here. */}
      <h2 id="team-plan" className="mt-10 scroll-mt-6 font-heading text-2xl font-bold">
        Team plan
      </h2>
    </>
  );
}
