import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { collectDescendantTopicIds } from "@/lib/question-utils";
import { questionInclude, serializeQuestion, type QuestionRow } from "@/lib/serializers";
import type { PaginatedQuestions } from "@/lib/types";
import type { QuestionListQuery } from "@/lib/validations";

export function buildQuestionWhere(query: Partial<QuestionListQuery>): Prisma.QuestionWhereInput {
  const where: Prisma.QuestionWhereInput = { deletedAt: null };
  const paperFilter: Prisma.PaperWhereInput = {};

  if (query.subjectId) paperFilter.subjectId = query.subjectId;
  if (query.yearFrom !== undefined || query.yearTo !== undefined) {
    paperFilter.year = {
      ...(query.yearFrom !== undefined ? { gte: query.yearFrom } : {}),
      ...(query.yearTo !== undefined ? { lte: query.yearTo } : {}),
    };
  }
  if (query.term) paperFilter.term = { equals: query.term, mode: "insensitive" };
  if (query.paperId) where.paperId = query.paperId;
  if (Object.keys(paperFilter).length > 0) where.paper = paperFilter;

  if (query.questionTypeId) where.questionTypeId = query.questionTypeId;
  if (query.difficulty) where.difficulty = query.difficulty;
  if (query.marksMin !== undefined || query.marksMax !== undefined) {
    where.marks = {
      ...(query.marksMin !== undefined ? { gte: query.marksMin } : {}),
      ...(query.marksMax !== undefined ? { lte: query.marksMax } : {}),
    };
  }
  if (query.tag) where.tags = { some: { tag: { equals: query.tag, mode: "insensitive" } } };

  if (query.q) {
    const contains = { contains: query.q, mode: "insensitive" as const };
    where.OR = [
      { translations: { some: { questionText: contains } } },
      { translations: { some: { explanation: contains } } },
      { mcqOptions: { some: { translations: { some: { optionText: contains } } } } },
      { structuredParts: { some: { translations: { some: { partText: contains } } } } },
      { structuredParts: { some: { answers: { some: { answerText: contains } } } } },
    ];
  }
  return where;
}

export async function resolveTopicFilter(topicId: string | undefined): Promise<string[] | undefined> {
  if (!topicId) return undefined;
  const root = await prisma.topic.findUnique({ where: { id: topicId }, select: { id: true, subjectId: true } });
  if (!root) return [topicId];
  const topics = await prisma.topic.findMany({
    where: { subjectId: root.subjectId },
    select: { id: true, parentTopicId: true },
  });
  return collectDescendantTopicIds(topics, topicId);
}

export async function listQuestions(query: QuestionListQuery): Promise<PaginatedQuestions> {
  const where = buildQuestionWhere(query);
  if (query.topicId) {
    where.topics = { some: { topicId: { in: await resolveTopicFilter(query.topicId) } } };
  }
  const skip = (query.page - 1) * query.pageSize;
  const [rows, total] = await prisma.$transaction([
    prisma.question.findMany({
      where,
      include: questionInclude,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
    }),
    prisma.question.count({ where }),
  ]);
  return {
    items: rows.map(serializeQuestion),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getQuestionRow(id: string): Promise<QuestionRow | null> {
  return prisma.question.findFirst({ where: { id, deletedAt: null }, include: questionInclude });
}

/** Fetch rows in the shape needed to build snapshots. */
export async function getQuestionsForSnapshot(ids: string[]) {
  return prisma.question.findMany({
    where: { id: { in: ids }, deletedAt: null },
    include: {
      questionType: true,
      translations: true,
      mcqOptions: { include: { translations: true }, orderBy: { order: "asc" } },
      structuredParts: {
        include: { translations: true, answers: true },
        orderBy: { order: "asc" },
      },
      images: { orderBy: { order: "asc" } },
      topics: { include: { topic: true } },
      tags: true,
      paper: { select: { subjectId: true } },
    },
  });
}
