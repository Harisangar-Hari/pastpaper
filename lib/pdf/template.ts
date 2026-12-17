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
import type { LanguageValue } from "@/lib/types";
import {
  inter400,
  inter600,
  inter700,
  tamil400,
  tamil600,
  tamil700,
} from "./fonts-data";

function esc(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fontFaces(): string {
  return `
  @font-face{font-family:'Inter';font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${inter400}) format('woff2');}
  @font-face{font-family:'Inter';font-style:normal;font-weight:600;font-display:block;src:url(data:font/woff2;base64,${inter600}) format('woff2');}
  @font-face{font-family:'Inter';font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,${inter700}) format('woff2');}
  @font-face{font-family:'Noto Sans Tamil';font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${tamil400}) format('woff2');}
  @font-face{font-family:'Noto Sans Tamil';font-style:normal;font-weight:600;font-display:block;src:url(data:font/woff2;base64,${tamil600}) format('woff2');}
  @font-face{font-family:'Noto Sans Tamil';font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,${tamil700}) format('woff2');}`;
}

const CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Inter', 'Noto Sans Tamil', sans-serif;
    color: #111827;
    font-size: 10.6pt;
    line-height: 1.5;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .ta { font-family: 'Noto Sans Tamil', 'Inter', sans-serif; }
  .txt { white-space: pre-wrap; overflow-wrap: anywhere; }
  .alt { border-left: 2.5px solid #a5b4fc; padding-left: 8px; margin-top: 3px; color: #374151; }
  .paper-head { border-bottom: 2.2px solid #1e293b; padding-bottom: 10px; margin-bottom: 14px; }
  .eyebrow {
    display: inline-block; font-size: 8pt; font-weight: 700; letter-spacing: 0.12em;
    text-transform: uppercase; color: #4338ca; background: #eef2ff;
    border-radius: 999px; padding: 3px 10px; margin-bottom: 6px;
  }
  h1 { font-size: 19pt; line-height: 1.2; font-weight: 700; margin: 2px 0 3px; color: #0f172a; }
  .subject { font-size: 10.5pt; color: #334155; font-weight: 600; margin-bottom: 9px; }
  .meta-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
  .meta-box {
    border: 1px solid #e2e8f0; border-radius: 8px; padding: 5px 12px; background: #f8fafc;
    font-size: 9.2pt; color: #475569;
  }
  .meta-box strong { color: #0f172a; font-weight: 700; margin-left: 4px; }
  .instructions {
    margin-top: 10px; border: 1px solid #e2e8f0; border-left: 3.5px solid #6366f1;
    border-radius: 7px; padding: 8px 12px; background: #fafaff;
  }
  .instructions-title { font-size: 8.6pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4338ca; margin-bottom: 3px; }
  .instructions .txt { font-size: 9.6pt; color: #334155; }
  .section { margin-top: 15px; }
  .section-title {
    font-size: 12pt; font-weight: 700; color: #1e293b; margin: 0 0 9px;
    padding: 5px 10px; background: #f1f5f9; border-left: 4px solid #4f46e5; border-radius: 4px;
    break-after: avoid; page-break-after: avoid;
  }
  .question { margin-bottom: 13px; break-inside: avoid; page-break-inside: avoid; }
  .q-row { display: flex; align-items: flex-start; gap: 8px; }
  .q-no { flex: 0 0 28px; font-weight: 700; color: #0f172a; padding-top: 1px; }
  .q-no.wide { flex-basis: 44px; white-space: nowrap; }
  .q-body { flex: 1 1 auto; min-width: 0; }
  .q-marks { flex: 0 0 auto; white-space: nowrap; font-weight: 700; color: #4338ca; font-size: 9.4pt; padding-left: 6px; }
  .stem { font-weight: 500; }
  .options { display: grid; grid-template-columns: 1fr 1fr; column-gap: 18px; row-gap: 5px; margin-top: 6px; }
  .option { display: flex; gap: 6px; align-items: flex-start; break-inside: avoid; }
  .opt-label {
    flex: 0 0 20px; height: 20px; line-height: 20px; text-align: center; border-radius: 50%;
    border: 1px solid #c7d2fe; background: #eef2ff; color: #3730a3; font-size: 8.8pt; font-weight: 700;
  }
  .option-body { flex: 1 1 auto; min-width: 0; }
  .parts { margin-top: 5px; }
  .part { display: flex; gap: 7px; align-items: flex-start; margin-top: 4px; break-inside: avoid; page-break-inside: avoid; }
  .part-label { flex: 0 0 26px; font-weight: 600; color: #334155; }
  .part-body { flex: 1 1 auto; min-width: 0; }
  .part-marks { flex: 0 0 auto; font-weight: 600; color: #4338ca; font-size: 9.4pt; }
  figure { margin: 7px 0 0; break-inside: avoid; page-break-inside: avoid; }
  figure img { max-width: 100%; max-height: 300px; border: 1px solid #e2e8f0; border-radius: 6px; }
  figcaption { font-size: 8.8pt; color: #64748b; margin-top: 3px; }
  .answer-block { margin-bottom: 11px; break-inside: avoid; page-break-inside: avoid; }
  .answer-head { font-weight: 700; color: #0f172a; }
  .answer-pill {
    display: inline-block; min-width: 24px; text-align: center; padding: 1px 8px; margin-left: 4px;
    border-radius: 6px; background: #dcfce7; color: #166534; font-weight: 700;
  }
  .answer-sub { font-weight: 600; color: #334155; margin-top: 1px; }
  .explain { margin-top: 5px; padding: 5px 9px; background: #f8fafc; border-left: 2.5px solid #94a3b8; border-radius: 4px; font-size: 9.8pt; }
  .explain-label { font-weight: 700; color: #475569; font-size: 8.6pt; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 1px; }
  .muted { color: #64748b; font-style: italic; }
  .empty-note { color: #64748b; font-style: italic; font-size: 9.8pt; }
  .end-note { text-align: center; color: #94a3b8; font-size: 8.6pt; letter-spacing: 0.18em; text-transform: uppercase; margin-top: 22px; }
`;

function blockHtml(block: LanguageBlock, extraClass = ""): string {
  return `<div class="txt ${block.lang === "ta" ? "ta" : ""} ${extraClass}">${esc(block.text)}</div>`;
}

function blocksHtml(blocks: LanguageBlock[], altClass = true): string {
  return blocks
    .map((block) => blockHtml(block, altClass && block.alt ? "alt" : ""))
    .join("");
}

function subjectHtml(model: ExportModel): string {
  const parts: string[] = [];
  if (model.language !== "ta") parts.push(`<span>${esc(model.subjectEn)}</span>`);
  if (model.language !== "en" && model.subjectTa) parts.push(`<span class="ta">${esc(model.subjectTa)}</span>`);
  if (parts.length === 0) parts.push(`<span>${esc(model.subjectEn)}</span>`);
  return parts.join('<span style="color:#94a3b8;"> &nbsp;·&nbsp; </span>');
}

function headerHtml(model: ExportModel): string {
  const isKey = model.kind === "answers";
  const instructionBlocks = pickBlocks(
    { en: model.instructionsEn, ta: model.instructionsTa },
    model.language
  );
  const instructions = instructionBlocks.length
    ? `<div class="instructions">
        <div class="instructions-title">${isKey ? "Marking notes" : "Instructions"}</div>
        ${blocksHtml(instructionBlocks, true)}
      </div>`
    : "";

  return `<header class="paper-head">
    <div class="eyebrow">${isKey ? "Answer Key · Teacher Copy" : "Question Paper"}</div>
    <h1>${isKey ? "Answer Key — " : ""}${esc(model.title)}</h1>
    <div class="subject">${subjectHtml(model)}</div>
    <div class="meta-row">
      ${isKey ? "" : `<div class="meta-box">Time<strong>${esc(formatDuration(model.durationMinutes))}</strong></div>`}
      <div class="meta-box">Total Marks<strong>${model.totalMarks}</strong></div>
      ${isKey ? `<div class="meta-box">Sections<strong>${model.sections.length}</strong></div>` : ""}
    </div>
    ${isKey ? "" : instructions}
  </header>`;
}

function imagesHtml(
  images: ExportItem["snapshot"]["images"],
  language: LanguageValue,
  origin: string
): string {
  const visible = images.filter((image) => {
    if (!image.language || language === "both") return true;
    return image.language === language;
  });
  return visible
    .map((image) => {
      const src = esc(resolveAssetUrl(image.url, origin));
      const caption = image.caption ? `<figcaption>${esc(image.caption)}</figcaption>` : "";
      return `<figure><img src="${src}" alt="${esc(image.caption || "Question image")}">${caption}</figure>`;
    })
    .join("");
}

function renderPaperQuestion(item: ExportItem, model: ExportModel, origin: string): string {
  const s = item.snapshot;
  const lang = model.language;
  const stem = blocksHtml(snapshotStemBlocks(s, lang));
  let body = `<div class="txt stem">${stem}</div>`;

  if (s.questionType.isMcq || s.mcqOptions.length > 0) {
    const options = s.mcqOptions
      .map(
        (option) => `<div class="option">
          <span class="opt-label">${esc(option.label)}</span>
          <div class="option-body">${blocksHtml(pickBlocks(option.text, lang))}</div>
        </div>`
      )
      .join("");
    body += `<div class="options">${options}</div>`;
  } else if (s.structuredParts.length > 0) {
    const parts = s.structuredParts
      .map(
        (part) => `<div class="part">
          <div class="part-label">(${esc(part.partLabel)})</div>
          <div class="part-body">${blocksHtml(pickBlocks(part.text, lang))}</div>
          <div class="part-marks">(${part.marks})</div>
        </div>`
      )
      .join("");
    body += `<div class="parts">${parts}</div>`;
  }
  body += imagesHtml(s.images, lang, origin);

  return `<article class="question">
    <div class="q-row">
      <div class="q-no">${esc(item.label)}.</div>
      <div class="q-body">${body}</div>
      <div class="q-marks">[${item.marks}${item.marks === 1 ? " mark" : " marks"}]</div>
    </div>
  </article>`;
}

function renderAnswer(item: ExportItem, model: ExportModel): string {
  const s = item.snapshot;
  const lang = model.language;

  if (s.questionType.isMcq || s.mcqOptions.length > 0) {
    const correct = s.mcqOptions.find((o) => o.isCorrect);
    const explanation = snapshotExplanationBlocks(s, lang);
    return `<article class="answer-block">
      <div class="q-row">
        <div class="q-no">${esc(item.label)}.</div>
        <div class="q-body">
          <div class="answer-head">Q${esc(item.label)}: <span class="answer-pill">${esc(correct?.label ?? "—")}</span></div>
          <div style="margin-top:3px;">${correct ? blocksHtml(pickBlocks(correct.text, lang)) : '<span class="muted">No correct option marked.</span>'}</div>
          ${
            explanation.length
              ? `<div class="explain"><div class="explain-label">Explanation</div>${blocksHtml(explanation)}</div>`
              : ""
          }
        </div>
        <div class="q-marks">[${item.marks}]</div>
      </div>
    </article>`;
  }

  const parts = s.structuredParts
    .map((part) => {
      const answerBlocks = pickBlocks(part.answer, lang);
      const answerHtml = answerBlocks.length
        ? blocksHtml(answerBlocks)
        : `<div class="muted">Model answer not provided.</div>`;
      return `<div class="part">
        <div class="part-label">${esc(item.label)}(${esc(part.partLabel)})</div>
        <div class="part-body">${answerHtml}</div>
        <div class="part-marks">[${part.marks}${part.marks === 1 ? " mark" : " marks"}]</div>
      </div>`;
    })
    .join("");

  return `<article class="answer-block">
    <div class="q-row">
      <div class="q-no wide">${esc(item.label)}.</div>
      <div class="q-body">
        <div class="answer-sub">${esc(s.questionType.name)} · Model answer</div>
        <div class="parts">${parts}</div>
      </div>
      <div class="q-marks">[${item.marks}]</div>
    </div>
  </article>`;
}

export function buildPdfHtml(model: ExportModel, origin: string): string {
  const isKey = model.kind === "answers";
  const sectionsHtml = model.sections
    .map(
      (section) => `<section class="section">
        <h2 class="section-title">${esc(section.title)}</h2>
        ${section.items.map((item) => (isKey ? renderAnswer(item, model) : renderPaperQuestion(item, model, origin))).join("")}
      </section>`
    )
    .join("");

  return `<!doctype html>
<html lang="${model.language === "ta" ? "ta" : "en"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(isKey ? "Answer Key — " : "")}${esc(model.title)}</title>
<style>${fontFaces()}${CSS}</style>
</head>
<body>
${headerHtml(model)}
${sectionsHtml || '<p class="empty-note">This paper has no questions.</p>'}
<div class="end-note">${isKey ? "End of answer key" : "End of question paper"}</div>
</body>
</html>`;
}
