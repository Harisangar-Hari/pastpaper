import type { QuestionSnapshot } from "@/lib/types";

export interface SnapshotSource {
  id: string;
  questionNo: string;
  marks: number;
  difficulty: string;
  questionType: { id: string; name: string; isMcq: boolean };
  translations: { language: string; questionText: string; explanation: string | null }[];
  mcqOptions: {
    label: string;
    isCorrect: boolean;
    order: number;
    translations: { language: string; optionText: string }[];
  }[];
  structuredParts: {
    partLabel: string;
    marks: number;
    order: number;
    translations: { language: string; partText: string }[];
    answers: { language: string; answerText: string; marks?: number | null }[];
  }[];
  images: { imageUrl: string; caption: string | null; language: string | null; order: number }[];
  topics: { topic: { nameEn: string; nameTa: string | null } }[];
  tags: { tag: string }[];
}

function bilingualText<T extends { language: string }>(
  items: T[],
  field: keyof T
): { en: string | null; ta: string | null } {
  const pick = (lang: string) => {
    const value = items.find((item) => item.language === lang)?.[field];
    return typeof value === "string" && value.trim() ? value : null;
  };
  return { en: pick("en"), ta: pick("ta") };
}

/**
 * Builds the frozen representation that is stored on GeneratedPaperQuestion.
 * Exports and views read only this shape, so later edits to source questions never leak in.
 */
export function buildQuestionSnapshot(source: SnapshotSource): QuestionSnapshot {
  const en = source.translations.find((t) => t.language === "en");
  const ta = source.translations.find((t) => t.language === "ta");

  return {
    questionId: source.id,
    questionNo: source.questionNo,
    questionType: {
      id: source.questionType.id,
      name: source.questionType.name,
      isMcq: source.questionType.isMcq,
    },
    difficulty: source.difficulty as QuestionSnapshot["difficulty"],
    marks: source.marks,
    translations: {
      en: en ? { questionText: en.questionText, explanation: en.explanation ?? null } : null,
      ta: ta ? { questionText: ta.questionText, explanation: ta.explanation ?? null } : null,
    },
    mcqOptions: [...source.mcqOptions]
      .sort((a, b) => a.order - b.order)
      .map((option) => ({
        label: option.label,
        isCorrect: option.isCorrect,
        order: option.order,
        text: bilingualText(option.translations, "optionText"),
      })),
    structuredParts: [...source.structuredParts]
      .sort((a, b) => a.order - b.order)
      .map((part) => ({
        partLabel: part.partLabel,
        marks: part.marks,
        order: part.order,
        text: bilingualText(part.translations, "partText"),
        answer: bilingualText(part.answers, "answerText"),
      })),
    images: [...source.images]
      .sort((a, b) => a.order - b.order)
      .map((image) => ({
        url: image.imageUrl,
        caption: image.caption,
        language: image.language,
        order: image.order,
      })),
    topics: source.topics.map(({ topic }) => ({ nameEn: topic.nameEn, nameTa: topic.nameTa })),
    tags: source.tags.map((t) => t.tag),
  };
}
