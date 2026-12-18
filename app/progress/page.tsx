import { redirect } from "next/navigation";

/** Progress isn't built (it is a nice-to-have), so this address opens Today instead. */
export default function Page() {
  redirect("/");
}
