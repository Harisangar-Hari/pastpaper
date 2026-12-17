import type { Metadata } from "next";
import { getQuestionFormOptions } from "@/lib/form-data";
import { QuestionForm } from "@/components/questions/question-form";

export const metadata: Metadata = { title: "Add question" };

export default async function NewQuestionPage() {
  const { subjects, questionTypes } = await getQuestionFormOptions();
  return <QuestionForm mode="create" subjects={subjects} questionTypes={questionTypes} />;
}
