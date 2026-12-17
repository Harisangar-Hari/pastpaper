import type {
  ContentLanguageValue,
  DifficultyValue,
  LanguageValue,
  McqOptionDTO,
  QuestionDTO,
  QuestionSnapshot,
  StructuredPartDTO,
  TopicDTO,
} from "@/lib/types";

export function getTranslation<T extends { language: string }>(
  items: T[] | undefined | null,
  language: string
): T | undefined {
  return items?.find((item) => item.language === language);
}

export function getLocalizedText<T extends { language: string }>(
  items: T[] | undefined | null,
  language: string,
  field: keyof T
): string {
  return (getTranslation(items, language)?.[field] as string | undefined) ?? "";
}

/** Returns text for the requested language, falling back to the other language when empty. */
export function pickText<T extends { language: string }>(
  items: T[] | undefined | null,
  language: string,
  field: keyof T
): { text: string; usedLanguage: "en" | "ta" | null } {
  const order = language === "ta" ? ["ta", "en"] : ["en", "ta"];
  for (const lang of order) {
    const value = getTranslation(items, lang)?.[field];
    if (typeof value === "string" && value.trim()) {
      return { text: value, usedLanguage: lang as "en" | "ta" };
    }
  }
  return { text: "", usedLanguage: null };
}

export function questionTextFor(question: QuestionDTO, language: "en" | "ta"): string {
  return pickText(question.translations, language, "questionText").text;
}

export function snapshotTextFor(snapshot: QuestionSnapshot, language: "en" | "ta"): { text: string; used: "en" | "ta" } {
  const preferred = snapshot.translations[language]?.questionText?.trim();
  if (preferred) return { text: preferred, used: language };
  const other = language === "ta" ? "en" : "ta";
  const fallback = snapshot.translations[other]?.questionText?.trim() ?? "";
  return { text: fallback, used: other };
}

export function snapshotOptionText(
  option: QuestionSnapshot["mcqOptions"][number],
  language: "en" | "ta"
): string {
  const pref = option.text[language]?.trim();
  if (pref) return pref;
  return option.text[language === "ta" ? "en" : "ta"]?.trim() ?? "";
}

export function snapshotPartText(part: QuestionSnapshot["structuredParts"][number], language: "en" | "ta"): string {
  const pref = part.text[language]?.trim();
  if (pref) return pref;
  return part.text[language === "ta" ? "en" : "ta"]?.trim() ?? "";
}

export function snapshotAnswerText(part: QuestionSnapshot["structuredParts"][number], language: "en" | "ta"): string {
  const pref = part.answer[language]?.trim();
  if (pref) return pref;
  return part.answer[language === "ta" ? "en" : "ta"]?.trim() ?? "";
}

export const DIFFICULTY_META: Record<DifficultyValue, { label: string; badge: string; dot: string }> = {
  EASY: {
    label: "Easy",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  MEDIUM: {
    label: "Medium",
    badge: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  HARD: {
    label: "Hard",
    badge: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300",
    dot: "bg-rose-500",
  },
};

export const LANGUAGE_LABELS: Record<LanguageValue, string> = {
  en: "English only",
  ta: "Tamil only",
  both: "English + Tamil",
};

export const TERM_OPTIONS = [
  "Term 1",
  "Term 2",
  "Term 3",
  "Model",
  "Past",
  "Provincial",
  "Uncategorized",
];

export const MODEL_TYPE_OPTIONS = ["Past", "Model", "Provincial", "School", "Other"];

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function effectiveMarks(snapshot: QuestionSnapshot, marksOverride: number | null): number {
  return marksOverride ?? snapshot.marks;
}

export function sumPartMarks(parts: { marks: number | string | undefined }[] | undefined): number {
  return (parts ?? []).reduce((total, part) => total + (Number(part.marks) || 0), 0);
}

export function buildTopicTree(topics: TopicDTO[]): TopicDTO[] {
  const byId = new Map<string, TopicDTO>();
  for (const topic of topics) byId.set(topic.id, { ...topic, children: [] });
  const roots: TopicDTO[] = [];
  for (const topic of byId.values()) {
    if (topic.parentTopicId && byId.has(topic.parentTopicId)) {
      byId.get(topic.parentTopicId)!.children!.push(topic);
    } else {
      roots.push(topic);
    }
  }
  const sortRec = (nodes: TopicDTO[]) => {
    nodes.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    nodes.forEach((node) => sortRec(node.children ?? []));
  };
  sortRec(roots);
  return roots;
}

export function flattenTopicTree(topics: TopicDTO[], depth = 0): (TopicDTO & { depth: number })[] {
  const result: (TopicDTO & { depth: number })[] = [];
  for (const topic of topics) {
    result.push({ ...topic, depth });
    if (topic.children?.length) result.push(...flattenTopicTree(topic.children, depth + 1));
  }
  return result;
}

export function collectDescendantTopicIds(topics: { id: string; parentTopicId: string | null }[], rootId: string): string[] {
  const ids = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const topic of topics) {
      if (topic.parentTopicId && ids.has(topic.parentTopicId) && !ids.has(topic.id)) {
        ids.add(topic.id);
        changed = true;
      }
    }
  }
  return [...ids];
}

export function languageShortLabel(language: LanguageValue): string {
  if (language === "en") return "EN";
  if (language === "ta") return "TA";
  return "EN + TA";
}

export function optionLabelFromIndex(index: number): string {
  return String.fromCharCode(65 + index);
}

export function partLabelFromIndex(index: number): string {
  return String.fromCharCode(97 + index);
}

export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const tag = raw.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

export function languageTextClass(language: string | null | undefined): string {
  return language === "ta" ? "font-tamil" : "";
}

export function questionLanguage(
  question: Pick<QuestionDTO, "translations">,
  language: ContentLanguageValue
): "en" | "ta" {
  const has = (lang: string) => question.translations.some((t) => t.language === lang && t.questionText.trim());
  if (language === "ta") return has("ta") ? "ta" : "en";
  return "en";
}
