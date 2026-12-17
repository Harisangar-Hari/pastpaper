import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { GeneratedPapersManager } from "./generated-papers-manager";

export const metadata: Metadata = { title: "Generated Papers" };

export default async function GeneratedPapersPage() {
  const user = await getSessionUser();
  if (!user?.id) redirect("/login");
  return <GeneratedPapersManager userId={user.id} role={user.role} />;
}
