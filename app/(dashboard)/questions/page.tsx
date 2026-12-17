import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { QuestionsBank } from "./questions-bank";

export const metadata: Metadata = { title: "Question Bank" };

export default async function QuestionsPage() {
  const user = await getSessionUser();
  if (!user?.id) redirect("/login");
  return <QuestionsBank userId={user.id} role={user.role} />;
}
