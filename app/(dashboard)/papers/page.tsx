import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PapersManager } from "./papers-manager";

export const metadata: Metadata = { title: "Past Papers" };

export default async function PapersPage() {
  const user = await getSessionUser();
  if (!user?.id) redirect("/login");
  return <PapersManager userId={user.id} role={user.role} />;
}
