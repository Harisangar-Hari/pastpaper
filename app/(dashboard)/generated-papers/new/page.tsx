import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import {
  serializeQuestionType,
  serializeSubject,
  serializeTopic,
} from "@/lib/serializers";
import { PaperBuilder } from "./paper-builder";

export const metadata: Metadata = { title: "New generated paper" };

export default async function NewGeneratedPaperPage() {
  const [subjects, topics, questionTypes] = await Promise.all([
    prisma.subject.findMany({ orderBy: { nameEn: "asc" } }),
    prisma.topic.findMany({ orderBy: { nameEn: "asc" } }),
    prisma.questionType.findMany({
      orderBy: [{ isMcq: "desc" }, { name: "asc" }],
      include: { _count: { select: { questions: true } } },
    }),
  ]);

  return (
    <PaperBuilder
      subjects={subjects.map(serializeSubject)}
      topics={topics.map(serializeTopic)}
      questionTypes={questionTypes.map(serializeQuestionType)}
    />
  );
}
