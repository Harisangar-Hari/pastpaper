import { prisma } from "@/lib/prisma";
import {
  serializePaper,
  serializeQuestionType,
  serializeSubject,
  serializeTopic,
} from "@/lib/serializers";

/** Loads subjects (with topics and paper contexts) and question types for the question form. */
export async function getQuestionFormOptions() {
  const [subjects, questionTypes] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { nameEn: "asc" },
      include: {
        topics: { orderBy: { nameEn: "asc" } },
        papers: {
          orderBy: [{ year: "desc" }, { createdAt: "desc" }],
          include: {
            subject: { select: { id: true, nameEn: true, nameTa: true, code: true } },
            creator: { select: { id: true, name: true, email: true } },
            _count: { select: { questions: true } },
          },
        },
      },
    }),
    prisma.questionType.findMany({
      orderBy: [{ isMcq: "desc" }, { name: "asc" }],
      include: { _count: { select: { questions: true } } },
    }),
  ]);

  return {
    subjects: subjects.map((subject) => ({
      ...serializeSubject(subject),
      topics: subject.topics.map(serializeTopic),
      papers: subject.papers.map(serializePaper),
    })),
    questionTypes: questionTypes.map(serializeQuestionType),
  };
}
