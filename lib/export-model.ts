import type {
  GeneratedPaperDTO,
  LanguageValue,
  NumberingValue,
  QuestionSnapshot,
} from "@/lib/types";

export type ExportKind = "paper" | "answers";

export interface ExportItem {
  /** Number printed in the export: auto sequence ("1", "2", …) or the original question number. */
  label: string;
  /** Effective marks (marksOverride when set, otherwise the frozen snapshot marks). */
  marks: number;
  snapshot: QuestionSnapshot;
}

export interface ExportSection {
  title: string;
  items: ExportItem[];
}

export interface ExportModel {
  kind: ExportKind;
  language: LanguageValue;
  title: string;
  subjectEn: string;
  subjectTa: string | null;
  durationMinutes: number | null;
  totalMarks: number;
  instructionsEn: string | null;
  instructionsTa: string | null;
  generatedDate: string;
  sections: ExportSection[];
}

export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "—";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  if (mins > 0) parts.push(`${mins} minute${mins === 1 ? "" : "s"}`);
  return parts.join(" ");
}

export function buildExportModel(
  paper: GeneratedPaperDTO,
  kind: ExportKind,
  language: LanguageValue,
  numbering: NumberingValue
): ExportModel {
  let counter = 0;
  const sections: ExportSection[] = [...paper.sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      const questions = [...section.questions].sort((a, b) => a.orderNo - b.orderNo);
      return {
        title: section.title,
        items: questions.map((q) => {
          counter += 1;
          return {
            label: numbering === "preserve" ? q.snapshotJson.questionNo : String(counter),
            marks: q.marksOverride ?? q.snapshotJson.marks,
            snapshot: q.snapshotJson,
          };
        }),
      };
    })
    .filter((section) => section.items.length > 0);

  const totalMarks = sections.reduce(
    (sum, section) => sum + section.items.reduce((s, item) => s + item.marks, 0),
    0
  );

  return {
    kind,
    language,
    title: paper.title,
    subjectEn: paper.subject?.nameEn ?? "Subject",
    subjectTa: paper.subject?.nameTa ?? null,
    durationMinutes: paper.durationMinutes,
    totalMarks,
    instructionsEn: paper.instructionsEn,
    instructionsTa: paper.instructionsTa,
    generatedDate: paper.createdAt,
    sections,
  };
}

export interface LanguageBlock {
  text: string;
  lang: "en" | "ta";
  alt: boolean;
}

/** Returns ordered text blocks for a bilingual field under the selected export language. */
export function pickBlocks(field: { en: string | null; ta: string | null }, language: LanguageValue): LanguageBlock[] {
  const en = field.en?.trim() ?? "";
  const ta = field.ta?.trim() ?? "";
  if (language === "both") {
    const blocks: LanguageBlock[] = [];
    if (en) blocks.push({ text: en, lang: "en", alt: false });
    if (ta) blocks.push({ text: ta, lang: "ta", alt: true });
    return blocks;
  }
  if (language === "ta") {
    if (ta) return [{ text: ta, lang: "ta", alt: false }];
    if (en) return [{ text: en, lang: "en", alt: false }];
    return [];
  }
  if (en) return [{ text: en, lang: "en", alt: false }];
  if (ta) return [{ text: ta, lang: "ta", alt: false }];
  return [];
}

export function snapshotStemBlocks(snapshot: QuestionSnapshot, language: LanguageValue): LanguageBlock[] {
  return pickBlocks(
    {
      en: snapshot.translations.en?.questionText ?? null,
      ta: snapshot.translations.ta?.questionText ?? null,
    },
    language
  );
}

export function snapshotExplanationBlocks(snapshot: QuestionSnapshot, language: LanguageValue): LanguageBlock[] {
  return pickBlocks(
    {
      en: snapshot.translations.en?.explanation ?? null,
      ta: snapshot.translations.ta?.explanation ?? null,
    },
    language
  );
}

export { resolveAssetUrl } from "@/lib/asset-url";
