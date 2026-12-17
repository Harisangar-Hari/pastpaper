import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { TopicsManager } from "./topics-manager";

export const metadata: Metadata = { title: "Topics" };

export default async function TopicsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");
  return <TopicsManager />;
}
