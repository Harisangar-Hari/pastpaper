import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getGeneratedPaperRow } from "@/lib/generated-server";
import { serializeGeneratedPaper } from "@/lib/serializers";
import { GeneratedPaperView } from "./generated-paper-view";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = await getGeneratedPaperRow(id);
  if (!row) return { title: "Generated paper not found" };
  return { title: row.title };
}

export default async function GeneratedPaperDetailPage({ params }: Props) {
  const { id } = await params;
  const [user, row] = await Promise.all([getSessionUser(), getGeneratedPaperRow(id)]);
  if (!user?.id) redirect("/login");
  if (!row) notFound();
  if (user.role !== "ADMIN" && row.createdBy !== user.id) redirect("/generated-papers");

  return <GeneratedPaperView paper={serializeGeneratedPaper(row)} />;
}
