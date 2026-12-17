import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { SubjectsManager } from "./subjects-manager";

export const metadata: Metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return <SubjectsManager />;
}
