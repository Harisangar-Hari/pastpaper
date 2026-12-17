import type { Prisma } from "@prisma/client";
import type {
  GeneratedPaperDTO,
  GeneratedPaperListItemDTO,
  PaperDTO,
  QuestionDTO,
  QuestionSnapshot,
  QuestionTypeDTO,
  SubjectDTO,
  TopicDTO,
  UserDTO,
} from "@/lib/types";

export const subjectSelect = { id: true, nameEn: true, nameTa: true, code: true } as const;

export const questionInclude = {
  paper: {
    include: {
      subject: { select: subjectSelect },
      creator: { select: { id: true, name: true, email: true } },
      _count: { select: { questions: true } },
    },
  },
  questionType: { include: { _count: { select: { questions: true } } } },
  translations: true,
  mcqOptions: { include: { translations: true }, orderBy: { order: "asc" } },
  structuredParts: {
    include: { translations: true, answers: true },
    orderBy: { order: "asc" },
  },
  topics: { include: { topic: true } },
  tags: true,
  images: { orderBy: { order: "asc" } },
  creator: { select: { id: true, name: true, email: true } },
  _count: { select: { generatedPaperQuestions: true } },
} satisfies Prisma.QuestionInclude;

export type QuestionRow = Prisma.QuestionGetPayload<{ include: typeof questionInclude }>;

export const paperInclude = {
  subject: { select: subjectSelect },
  creator: { select: { id: true, name: true, email: true } },
  _count: { select: { questions: true } },
} satisfies Prisma.PaperInclude;

export type PaperRow = Prisma.PaperGetPayload<{ include: typeof paperInclude }>;

const iso = (value: Date | string): string => (value instanceof Date ? value.toISOString() : value);

export function serializePaper(paper: any): PaperDTO {
  return {
    id: paper.id,
    subjectId: paper.subjectId,
    year: paper.year,
    term: paper.term,
    paperName: paper.paperName,
    modelType: paper.modelType ?? null,
    language: paper.language ?? null,
    createdBy: paper.createdBy,
    createdAt: iso(paper.createdAt),
    subject: paper.subject ?? undefined,
    creator: paper.creator ?? undefined,
    _count: paper._count ?? undefined,
  };
}

export function serializeTopic(topic: any): TopicDTO {
  return {
    id: topic.id,
    subjectId: topic.subjectId,
    nameEn: topic.nameEn,
    nameTa: topic.nameTa ?? null,
    parentTopicId: topic.parentTopicId ?? null,
    subject: topic.subject ?? undefined,
    _count: topic._count ?? undefined,
    children: topic.children ? topic.children.map(serializeTopic) : undefined,
  };
}

export function serializeQuestionType(type: any): QuestionTypeDTO {
  return {
    id: type.id,
    name: type.name,
    isMcq: type.isMcq,
    createdBy: type.createdBy ?? null,
    _count: type._count ?? undefined,
  };
}

export function serializeUser(user: any): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: iso(user.createdAt),
    _count: user._count ?? undefined,
  };
}

export function serializeQuestion(q: QuestionRow): QuestionDTO {
  return {
    id: q.id,
    paperId: q.paperId,
    questionNo: q.questionNo,
    questionTypeId: q.questionTypeId,
    difficulty: q.difficulty as QuestionDTO["difficulty"],
    marks: q.marks,
    createdBy: q.createdBy,
    createdAt: iso(q.createdAt),
    updatedAt: iso(q.updatedAt),
    paper: serializePaper(q.paper),
    questionType: serializeQuestionType(q.questionType),
    translations: q.translations.map((t) => ({
      id: t.id,
      language: t.language,
      questionText: t.questionText,
      explanation: t.explanation,
    })),
    mcqOptions: q.mcqOptions.map((o) => ({
      id: o.id,
      label: o.label,
      isCorrect: o.isCorrect,
      order: o.order,
      translations: o.translations.map((t) => ({
        id: t.id,
        language: t.language,
        optionText: t.optionText,
      })),
    })),
    structuredParts: q.structuredParts.map((p) => ({
      id: p.id,
      partLabel: p.partLabel,
      marks: p.marks,
      order: p.order,
      translations: p.translations.map((t) => ({
        id: t.id,
        language: t.language,
        partText: t.partText,
      })),
      answers: p.answers.map((a) => ({
        id: a.id,
        language: a.language,
        answerText: a.answerText,
        marks: a.marks,
      })),
    })),
    topics: q.topics.map((qt) => ({ topicId: qt.topicId, topic: serializeTopic(qt.topic) })),
    tags: q.tags.map((t) => ({ tag: t.tag })),
    images: q.images.map((i) => ({
      id: i.id,
      imageUrl: i.imageUrl,
      caption: i.caption,
      language: i.language,
      order: i.order,
    })),
    creator: q.creator,
    _count: q._count,
  };
}

export function serializeSubject(s: any): SubjectDTO {
  return {
    id: s.id,
    nameEn: s.nameEn,
    nameTa: s.nameTa ?? null,
    code: s.code,
    _count: s._count ?? undefined,
  };
}

export const generatedPaperInclude = {
  subject: { select: subjectSelect },
  creator: { select: { id: true, name: true, email: true } },
  sections: {
    orderBy: { order: "asc" as const },
    include: { questions: { orderBy: { orderNo: "asc" as const } } },
  },
  questions: { orderBy: { orderNo: "asc" as const } },
} satisfies Prisma.GeneratedPaperInclude;

export type GeneratedPaperRow = Prisma.GeneratedPaperGetPayload<{ include: typeof generatedPaperInclude }>;

function serializeGeneratedQuestion(q: any) {
  return {
    id: q.id,
    generatedPaperId: q.generatedPaperId,
    sectionId: q.sectionId ?? null,
    questionId: q.questionId,
    orderNo: q.orderNo,
    marksOverride: q.marksOverride ?? null,
    snapshotJson: q.snapshotJson as QuestionSnapshot,
  };
}

export function serializeGeneratedPaper(p: GeneratedPaperRow | any): GeneratedPaperDTO {
  return {
    id: p.id,
    title: p.title,
    subjectId: p.subjectId,
    createdBy: p.createdBy,
    createdAt: iso(p.createdAt),
    totalMarks: p.totalMarks,
    durationMinutes: p.durationMinutes ?? null,
    instructionsEn: p.instructionsEn ?? null,
    instructionsTa: p.instructionsTa ?? null,
    language: p.language,
    numberingMode: p.numberingMode,
    subject: p.subject ?? undefined,
    creator: p.creator ?? undefined,
    sections: (p.sections ?? []).map((section: any) => ({
      id: section.id,
      title: section.title,
      order: section.order,
      questions: (section.questions ?? []).map(serializeGeneratedQuestion),
    })),
    questions: (p.questions ?? []).map(serializeGeneratedQuestion),
  };
}

export function serializeGeneratedPaperListItem(p: any): GeneratedPaperListItemDTO {
  return {
    id: p.id,
    title: p.title,
    subjectId: p.subjectId,
    createdBy: p.createdBy,
    createdAt: iso(p.createdAt),
    totalMarks: p.totalMarks,
    durationMinutes: p.durationMinutes ?? null,
    language: p.language,
    numberingMode: p.numberingMode,
    subject: p.subject ?? undefined,
    creator: p.creator ?? undefined,
    _count: p._count ?? undefined,
  };
}
