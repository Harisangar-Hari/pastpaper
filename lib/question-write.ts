import { prisma } from "@/lib/prisma";
import { ApiError, canManage, type SessionUser } from "@/lib/api";
import { normalizeTags } from "@/lib/question-utils";
import { questionInclude, serializeQuestion, type QuestionRow } from "@/lib/serializers";
import type { QuestionInput } from "@/lib/validations";

type QuestionTypeLite = { id: string; name: string; isMcq: boolean };

export interface NormalizedQuestionData {
  marks: number;
  translations: { language: string; questionText: string; explanation: string | null }[];
  options: {
    label: string;
    isCorrect: boolean;
    order: number;
    translations: { create: { language: string; optionText: string }[] };
  }[];
  parts: {
    partLabel: string;
    marks: number;
    order: number;
    translations: { create: { language: string; partText: string }[] };
    answers: { create: { language: string; answerText: string; marks: number }[] };
  }[];
  topicIds: string[];
  tags: string[];
  images: { imageUrl: string; caption: string | null; language: string | null; order: number }[];
}

/** Applies question-type-specific rules and returns clean nested create data. */
export function normalizeQuestionInput(input: QuestionInput, type: QuestionTypeLite): NormalizedQuestionData {
  if (!input.textEn.trim() && !input.textTa.trim()) {
    throw new ApiError(422, "Enter the question text in English, Tamil, or both");
  }

  const translations: NormalizedQuestionData["translations"] = [];
  if (input.textEn.trim() || input.explanationEn?.trim()) {
    translations.push({
      language: "en",
      questionText: input.textEn.trim(),
      explanation: input.explanationEn?.trim() || null,
    });
  }
  if (input.textTa.trim() || input.explanationTa?.trim()) {
    translations.push({
      language: "ta",
      questionText: input.textTa.trim(),
      explanation: input.explanationTa?.trim() || null,
    });
  }

  let marks: number;
  let options: NormalizedQuestionData["options"] = [];
  let parts: NormalizedQuestionData["parts"] = [];

  if (type.isMcq) {
    if (input.options.length < 2) throw new ApiError(422, "An MCQ needs at least 2 options");
    const correctCount = input.options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) throw new ApiError(422, "Mark exactly one option as the correct answer");
    const labels = new Set<string>();
    options = input.options.map((option, index) => {
      const label = option.label.trim().toUpperCase();
      if (labels.has(label)) throw new ApiError(422, `Option label "${label}" is used more than once`);
      labels.add(label);
      if (!option.textEn.trim() && !option.textTa.trim()) {
        throw new ApiError(422, `Option ${label} needs text in English or Tamil`);
      }
      const optionTranslations: { language: string; optionText: string }[] = [];
      if (option.textEn.trim()) optionTranslations.push({ language: "en", optionText: option.textEn.trim() });
      if (option.textTa.trim()) optionTranslations.push({ language: "ta", optionText: option.textTa.trim() });
      return {
        label,
        isCorrect: option.isCorrect,
        order: index,
        translations: { create: optionTranslations },
      };
    });
    if (!input.marks || input.marks < 1) throw new ApiError(422, "Enter the marks for this MCQ");
    marks = input.marks;
  } else {
    if (input.parts.length < 1) throw new ApiError(422, "Add at least one sub-part (a, b, c …) for this written question");
    const labels = new Set<string>();
    parts = input.parts.map((part, index) => {
      const label = part.partLabel.trim().toLowerCase();
      if (labels.has(label)) throw new ApiError(422, `Part label "${label}" is used more than once`);
      labels.add(label);
      if (!part.textEn.trim() && !part.textTa.trim()) {
        throw new ApiError(422, `Part (${label}) needs question text in English or Tamil`);
      }
      const partTranslations: { language: string; partText: string }[] = [];
      if (part.textEn.trim()) partTranslations.push({ language: "en", partText: part.textEn.trim() });
      if (part.textTa.trim()) partTranslations.push({ language: "ta", partText: part.textTa.trim() });
      const answers: { language: string; answerText: string; marks: number }[] = [];
      if (part.answerEn.trim()) answers.push({ language: "en", answerText: part.answerEn.trim(), marks: part.marks });
      if (part.answerTa.trim()) answers.push({ language: "ta", answerText: part.answerTa.trim(), marks: part.marks });
      return {
        partLabel: label,
        marks: part.marks,
        order: index,
        translations: { create: partTranslations },
        answers: { create: answers },
      };
    });
    marks = parts.reduce((sum, part) => sum + part.marks, 0);
  }

  return {
    marks,
    translations,
    options,
    parts,
    topicIds: [...new Set(input.topicIds.filter(Boolean))],
    tags: normalizeTags(input.tags),
    images: input.images.map((image, index) => ({
      imageUrl: image.url.trim(),
      caption: image.caption?.trim() || null,
      language: image.language || null,
      order: index,
    })),
  };
}

async function resolvePaperAndTopics(input: QuestionInput) {
  const [paper, type] = await Promise.all([
    prisma.paper.findUnique({ where: { id: input.paperId }, select: { id: true, subjectId: true } }),
    prisma.questionType.findUnique({ where: { id: input.questionTypeId } }),
  ]);
  if (!paper) throw new ApiError(422, "The selected paper context no longer exists");
  if (!type) throw new ApiError(422, "The selected question type no longer exists");

  const data = normalizeQuestionInput(input, type);
  if (data.topicIds.length > 0) {
    const topics = await prisma.topic.findMany({
      where: { id: { in: data.topicIds } },
      select: { id: true, subjectId: true },
    });
    if (topics.length !== data.topicIds.length) {
      throw new ApiError(422, "One or more selected topics no longer exist");
    }
    if (topics.some((t) => t.subjectId !== paper.subjectId)) {
      throw new ApiError(422, "Selected topics must belong to the same subject as the paper");
    }
  }
  return { paper, type, data };
}

function nestedCreate(data: NormalizedQuestionData) {
  return {
    translations: { create: data.translations },
    mcqOptions: { create: data.options },
    structuredParts: { create: data.parts },
    topics: { create: data.topicIds.map((topicId) => ({ topic: { connect: { id: topicId } } })) },
    tags: { create: data.tags.map((tag) => ({ tag })) },
    images: { create: data.images },
  };
}

export async function createQuestion(input: QuestionInput, user: SessionUser) {
  const { paper, type, data } = await resolvePaperAndTopics(input);
  const row = await prisma.question.create({
    data: {
      paperId: paper.id,
      questionNo: input.questionNo.trim(),
      questionTypeId: type.id,
      difficulty: input.difficulty,
      marks: data.marks,
      createdBy: user.id,
      ...nestedCreate(data),
    },
    include: questionInclude,
  });
  return serializeQuestion(row);
}

export async function updateQuestion(id: string, input: QuestionInput, user: SessionUser) {
  const existing = await prisma.question.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new ApiError(404, "Question not found");
  if (!canManage(existing.createdBy, user)) {
    throw new ApiError(403, "You can only edit questions that you created");
  }
  const { paper, type, data } = await resolvePaperAndTopics(input);

  const row = await prisma.$transaction(async (tx) => {
    await tx.questionTranslation.deleteMany({ where: { questionId: id } });
    await tx.mcqOption.deleteMany({ where: { questionId: id } });
    await tx.structuredPart.deleteMany({ where: { questionId: id } });
    await tx.questionTopic.deleteMany({ where: { questionId: id } });
    await tx.questionTag.deleteMany({ where: { questionId: id } });
    await tx.questionImage.deleteMany({ where: { questionId: id } });
    return tx.question.update({
      where: { id },
      data: {
        paperId: paper.id,
        questionNo: input.questionNo.trim(),
        questionTypeId: type.id,
        difficulty: input.difficulty,
        marks: data.marks,
        ...nestedCreate(data),
      },
      include: questionInclude,
    });
  });
  return serializeQuestion(row as QuestionRow);
}
