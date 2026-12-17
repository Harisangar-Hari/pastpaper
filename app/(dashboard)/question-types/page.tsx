import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { QuestionTypesManager } from "./question-types-manager";

export const metadata: Metadata = { title: "Question Types" };

export default async function QuestionTypesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return <QuestionTypesManager />;
}
