import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { canManage } from "@/lib/api";
import { getQuestionFormOptions } from "@/lib/form-data";
import { getQuestionRow } from "@/lib/questions-server";
import { serializeQuestion } from "@/lib/serializers";
import { QuestionForm } from "@/components/questions/question-form";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Edit question" };

export default async function EditQuestionPage({ params }: Props) {
  const { id } = await params;
  const [user, row] = await Promise.all([getSessionUser(), getQuestionRow(id)]);
  if (!row) notFound();
  if (!user || !canManage(row.createdBy, { id: user.id, role: user.role })) {
    redirect(`/questions/${id}`);
  }
  const [options, question] = await Promise.all([getQuestionFormOptions(), Promise.resolve(serializeQuestion(row))]);

  return (
    <QuestionForm
      mode="edit"
      subjects={options.subjects}
      questionTypes={options.questionTypes}
      initialQuestion={question}
    />
  );
}
