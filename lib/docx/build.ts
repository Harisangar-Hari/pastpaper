import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  TextRun,
} from "docx";
import sharp from "sharp";
import {
  formatDuration,
  pickBlocks,
  resolveAssetUrl,
  snapshotExplanationBlocks,
  snapshotStemBlocks,
  type ExportItem,
  type ExportModel,
  type LanguageBlock,
} from "@/lib/export-model";
import type { LanguageValue, QuestionSnapshot } from "@/lib/types";

const FONT_EN = "Inter";
const FONT_TA = "Noto Sans Tamil";
const BODY_SIZE = 21; // half-points => 10.5pt

interface RunOpts {
  size?: number;
  bold?: boolean;
  italics?: boolean;
  color?: string;
}

function runs(text: string, lang: "en" | "ta", opts: RunOpts = {}): TextRun[] {
  const font = lang === "ta" ? FONT_TA : FONT_EN;
  const lines = String(text ?? "").replace(/\r\n/g, "\n").split("\n");
  return lines.map(
    (line, index) =>
      new TextRun({
        text: line.length ? line : " ",
        font,
        size: opts.size ?? BODY_SIZE,
        bold: opts.bold,
        italics: opts.italics,
        color: opts.color ?? "111827",
        break: index > 0 ? 1 : undefined,
      })
  );
}

interface BlockParagraphOpts extends RunOpts {
  prefix?: TextRun[];
  indent?: number;
  keepNext?: boolean;
  after?: number;
  align?: (typeof AlignmentType)[keyof typeof AlignmentType];
}

function blocksToParagraphs(blocks: LanguageBlock[], opts: BlockParagraphOpts = {}): Paragraph[] {
  return blocks.map(
    (block, index) =>
      new Paragraph({
        children: [
          ...(index === 0 ? opts.prefix ?? [] : []),
          ...runs(block.text, block.lang, {
            size: opts.size,
            bold: opts.bold,
            italics: opts.italics,
            color: block.alt ? "374151" : opts.color,
          }),
        ],
        indent: { left: (opts.indent ?? 0) + (block.alt ? 260 : 0) },
        spacing: { after: index === blocks.length - 1 ? opts.after ?? 80 : 24, line: 276 },
        keepNext: opts.keepNext,
        keepLines: true,
        alignment: opts.align,
      })
  );
}

function subjectRuns(model: ExportModel): TextRun[] {
  const out: TextRun[] = [];
  if (model.language !== "ta") out.push(...runs(model.subjectEn, "en", { bold: true, size: 22, color: "334155" }));
  if (model.language !== "en" && model.subjectTa) {
    if (out.length) out.push(new TextRun({ text: "  ·  ", size: 22, color: "94A3B8" }));
    out.push(...runs(model.subjectTa, "ta", { bold: true, size: 22, color: "334155" }));
  }
  if (out.length === 0) out.push(...runs(model.subjectEn, "en", { bold: true, size: 22, color: "334155" }));
  return out;
}

function headerParagraphs(model: ExportModel): Paragraph[] {
  const isKey = model.kind === "answers";
  const out: Paragraph[] = [];

  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: runs(isKey ? "ANSWER KEY · TEACHER COPY" : "QUESTION PAPER", "en", {
        size: 17,
        bold: true,
        color: "4338CA",
      }),
    })
  );
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 70 },
      children: runs(`${isKey ? "Answer Key — " : ""}${model.title}`, "en", {
        size: 34,
        bold: true,
        color: "0F172A",
      }),
    })
  );
  out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 90 }, children: subjectRuns(model) }));
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: "1E293B", space: 6 } },
      children: runs(
        isKey
          ? `Total Marks: ${model.totalMarks}   |   ${model.sections.length} section(s)`
          : `Time: ${formatDuration(model.durationMinutes)}   |   Total Marks: ${model.totalMarks}`,
        "en",
        { bold: true, size: 21, color: "334155" }
      ),
    })
  );

  if (!isKey) {
    const instructionBlocks = pickBlocks({ en: model.instructionsEn, ta: model.instructionsTa }, model.language);
    if (instructionBlocks.length) {
      out.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          keepNext: true,
          children: runs("INSTRUCTIONS", "en", { size: 18, bold: true, color: "4338CA" }),
          shading: { type: ShadingType.CLEAR, fill: "F8FAFC", color: "auto" },
        })
      );
      out.push(...blocksToParagraphs(instructionBlocks, { indent: 180, size: 20, after: 60, keepNext: true }));
      out.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
    }
  }
  return out;
}

function sectionHeading(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 180, after: 100 },
    keepNext: true,
    keepLines: true,
    shading: { type: ShadingType.CLEAR, fill: "F1F5F9", color: "auto" },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color: "4F46E5", space: 8 } },
    children: runs(title, "en", { size: 25, bold: true, color: "1E293B" }),
  });
}

async function imageParagraphs(
  images: QuestionSnapshot["images"],
  language: LanguageValue,
  origin: string
): Promise<Paragraph[]> {
  const visible = images.filter((image) => !image.language || language === "both" || image.language === language);
  const out: Paragraph[] = [];

  for (const image of visible) {
    const caption = image.caption?.trim();
    try {
      const url = resolveAssetUrl(image.url, origin);
      const response = await fetch(url, { signal: AbortSignal.timeout(20000), cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const original = Buffer.from(await response.arrayBuffer());
      const meta = await sharp(original).metadata();
      const isPng = meta.format === "png";
      const isJpeg = meta.format === "jpeg";
      const data = isPng || isJpeg ? original : await sharp(original).png().toBuffer();
      const srcWidth = meta.width ?? 600;
      const srcHeight = meta.height ?? 400;
      let width = Math.min(srcWidth, 500);
      let height = Math.round((width * srcHeight) / srcWidth);
      if (height > 420) {
        height = 420;
        width = Math.round((height * srcWidth) / srcHeight);
      }
      out.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 70, after: 40 },
          keepNext: true,
          children: [
            new ImageRun({
              type: isJpeg ? "jpg" : "png",
              data,
              transformation: { width: Math.max(1, width), height: Math.max(1, height) },
            }),
          ],
        })
      );
      if (caption) {
        out.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: runs(caption, "en", { size: 18, italics: true, color: "64748B" }),
          })
        );
      }
    } catch (error) {
      console.warn(`[docx] Could not embed image ${image.url}:`, (error as Error).message);
      out.push(
        new Paragraph({
          indent: { left: 360 },
          spacing: { after: 80 },
          children: runs(`[Image could not be embedded${caption ? `: ${caption}` : ""}]`, "en", {
            size: 19,
            italics: true,
            color: "9F1239",
          }),
        })
      );
    }
  }
  return out;
}

function marksRuns(item: ExportItem): TextRun[] {
  return runs(`  [${item.marks}${item.marks === 1 ? " mark" : " marks"}]`, "en", {
    bold: true,
    size: 19,
    color: "4338CA",
  });
}

async function questionPaperChildren(model: ExportModel, origin: string): Promise<Paragraph[]> {
  const out: Paragraph[] = [...headerParagraphs(model)];
  const lang = model.language;

  for (const section of model.sections) {
    out.push(sectionHeading(section.title));
    for (const item of section.items) {
      const s = item.snapshot;
      const stem = snapshotStemBlocks(s, lang);
      const labelRuns = runs(`${item.label}. `, "en", { bold: true, size: 22 });

      if (stem.length) {
        out.push(
          new Paragraph({
            indent: { left: 120, hanging: 120 },
            spacing: { before: 120, after: 30, line: 290 },
            keepNext: true,
            keepLines: true,
            children: [
              ...labelRuns,
              ...runs(stem[0].text, stem[0].lang, { size: 22, color: "111827" }),
              ...marksRuns(item),
            ],
          })
        );
        for (const block of stem.slice(1)) {
          out.push(
            new Paragraph({
              indent: { left: 380 },
              spacing: { after: 30, line: 276 },
              keepNext: true,
              keepLines: true,
              children: runs(block.text, block.lang, { color: "374151" }),
            })
          );
        }
      } else {
        out.push(
          new Paragraph({
            spacing: { before: 120, after: 30 },
            keepNext: true,
            children: [...labelRuns, ...marksRuns(item)],
          })
        );
      }

      if (s.questionType.isMcq || s.mcqOptions.length > 0) {
        for (const option of s.mcqOptions) {
          const optionBlocks = pickBlocks(option.text, lang);
          const prefix = runs(`${option.label}.  `, "en", { bold: true, color: "3730A3" });
          if (optionBlocks.length === 0) {
            out.push(new Paragraph({ indent: { left: 480 }, spacing: { after: 30 }, keepNext: true, children: prefix }));
            continue;
          }
          out.push(...blocksToParagraphs([optionBlocks[0]], { prefix, indent: 480, keepNext: true, after: 24 }));
          out.push(...blocksToParagraphs(optionBlocks.slice(1), { indent: 740, keepNext: true, after: 24 }));
        }
      } else if (s.structuredParts.length > 0) {
        for (const part of s.structuredParts) {
          const partBlocks = pickBlocks(part.text, lang);
          const prefix = runs(`(${part.partLabel})  `, "en", { bold: true, color: "334155" });
          const partMarks = runs(`  (${part.marks})`, "en", { bold: true, size: 19, color: "4338CA" });
          if (partBlocks.length === 0) {
            out.push(
              new Paragraph({ indent: { left: 480 }, spacing: { after: 30 }, keepNext: true, children: [...prefix, ...partMarks] })
            );
            continue;
          }
          out.push(
            new Paragraph({
              indent: { left: 480 },
              spacing: { after: 24, line: 276 },
              keepNext: true,
              keepLines: true,
              children: [
                ...prefix,
                ...runs(partBlocks[0].text, partBlocks[0].lang, { color: "111827" }),
                ...partMarks,
              ],
            })
          );
          for (const block of partBlocks.slice(1)) {
            out.push(
              new Paragraph({
                indent: { left: 740 },
                spacing: { after: 24, line: 276 },
                keepNext: true,
                children: runs(block.text, block.lang, { color: "374151" }),
              })
            );
          }
        }
      }

      const imageParas = await imageParagraphs(s.images, lang, origin);
      out.push(...imageParas);
      // Small gap before the next question.
      out.push(new Paragraph({ spacing: { after: 90 }, children: [] }));
    }
  }
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240 },
      children: runs("— End of question paper —", "en", { size: 17, color: "94A3B8" }),
    })
  );
  return out;
}

function answerKeyChildren(model: ExportModel): Paragraph[] {
  const out: Paragraph[] = [...headerParagraphs(model)];
  const lang = model.language;

  for (const section of model.sections) {
    out.push(sectionHeading(section.title));
    for (const item of section.items) {
      const s = item.snapshot;
      if (s.questionType.isMcq || s.mcqOptions.length > 0) {
        const correct = s.mcqOptions.find((o) => o.isCorrect);
        out.push(
          new Paragraph({
            spacing: { before: 120, after: 30, line: 280 },
            keepNext: true,
            keepLines: true,
            children: [
              ...runs(`${item.label}. `, "en", { bold: true, size: 22 }),
              ...runs(`Q${item.label}: ${correct?.label ?? "—"}`, "en", { bold: true, size: 22, color: "166534" }),
              ...marksRuns(item),
            ],
          })
        );
        if (correct) {
          out.push(...blocksToParagraphs(pickBlocks(correct.text, lang), { indent: 420, keepNext: true, after: 30 }));
        } else {
          out.push(
            new Paragraph({ indent: { left: 420 }, children: runs("No correct option was marked.", "en", { italics: true, color: "64748B" }) })
          );
        }
        const explanation = snapshotExplanationBlocks(s, lang);
        if (explanation.length) {
          out.push(
            new Paragraph({
              indent: { left: 420 },
              spacing: { before: 40, after: 20 },
              keepNext: true,
              children: runs("Explanation", "en", { size: 18, bold: true, color: "475569" }),
            })
          );
          out.push(...blocksToParagraphs(explanation, { indent: 420, size: 20, after: 40 }));
        }
      } else {
        out.push(
          new Paragraph({
            spacing: { before: 120, after: 30, line: 280 },
            keepNext: true,
            keepLines: true,
            children: [
              ...runs(`${item.label}. `, "en", { bold: true, size: 22 }),
              ...runs(`${s.questionType.name} — Model Answers`, "en", { bold: true, size: 22, color: "1E293B" }),
              ...marksRuns(item),
            ],
          })
        );
        for (const part of s.structuredParts) {
          const answerBlocks = pickBlocks(part.answer, lang);
          const prefix = [
            ...runs(`(${part.partLabel}) `, "en", { bold: true, color: "334155" }),
            ...runs(`[${part.marks}${part.marks === 1 ? " mark" : " marks"}]  `, "en", { bold: true, size: 19, color: "4338CA" }),
          ];
          if (answerBlocks.length) {
            out.push(...blocksToParagraphs([answerBlocks[0]], { prefix, indent: 420, keepNext: true, after: 30 }));
            out.push(...blocksToParagraphs(answerBlocks.slice(1), { indent: 680, keepNext: true, after: 30 }));
          } else {
            out.push(
              new Paragraph({
                indent: { left: 420 },
                spacing: { after: 30 },
                keepNext: true,
                children: [...prefix, ...runs("Model answer not provided.", "en", { italics: true, color: "64748B" })],
              })
            );
          }
        }
      }
      out.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
    }
  }
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240 },
      children: runs("— End of answer key —", "en", { size: 17, color: "94A3B8" }),
    })
  );
  return out;
}

async function loadEmbeddedFonts() {
  try {
    const dir = path.join(process.cwd(), "public", "fonts", "ttf");
    const [interRegular, interBold, tamilRegular, tamilBold] = await Promise.all([
      readFile(path.join(dir, "Inter-Regular.ttf")),
      readFile(path.join(dir, "Inter-Bold.ttf")),
      readFile(path.join(dir, "NotoSansTamil-Regular.ttf")),
      readFile(path.join(dir, "NotoSansTamil-Bold.ttf")),
    ]);
    return [
      { name: FONT_EN, data: interRegular, bold: interBold },
      { name: FONT_TA, data: tamilRegular, bold: tamilBold },
    ];
  } catch (error) {
    console.warn("[docx] Could not load font files for embedding:", (error as Error).message);
    return undefined;
  }
}

/**
 * Builds one .docx file. Pass two models ([paper, answers]) to include the question paper
 * and the answer key in the same editable document.
 */
export async function buildDocx(models: ExportModel[], origin: string): Promise<Buffer> {
  const children: Paragraph[] = [];
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    if (i > 0) children.push(new Paragraph({ children: [new PageBreak()] }));
    if (model.kind === "answers") {
      children.push(...answerKeyChildren(model));
    } else {
      children.push(...(await questionPaperChildren(model, origin)));
    }
  }

  const fonts = await loadEmbeddedFonts();
  const doc = new Document({
    creator: "PastPaper",
    title: models[0]?.title ?? "Generated paper",
    description: "Generated by PastPaper",
    fonts,
    styles: {
      default: {
        document: {
          run: { font: FONT_EN, size: BODY_SIZE, color: "111827" },
          paragraph: { spacing: { after: 80, line: 276 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
