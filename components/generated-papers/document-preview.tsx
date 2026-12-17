import { CheckCircle2, Image as ImageIcon } from "lucide-react";
import {
  formatDuration,
  pickBlocks,
  snapshotExplanationBlocks,
  snapshotStemBlocks,
  type ExportItem,
  type ExportModel,
  type LanguageBlock,
} from "@/lib/export-model";
import type { LanguageValue } from "@/lib/types";
import { cn } from "@/lib/utils";

function TextBlocks({
  blocks,
  className,
  mutedClass = "border-l-[3px] border-indigo-200 pl-3 text-slate-600",
}: {
  blocks: LanguageBlock[];
  className?: string;
  mutedClass?: string;
}) {
  if (blocks.length === 0) return null;
  return (
    <div className={cn("space-y-1.5", className)}>
      {blocks.map((block, index) => (
        <p
          key={index}
          lang={block.lang}
          className={cn(
            "whitespace-pre-wrap break-words leading-relaxed",
            block.lang === "ta" && "font-tamil",
            block.alt ? mutedClass : "text-slate-900"
          )}
        >
          {block.text}
        </p>
      ))}
    </div>
  );
}

function visibleImages(images: ExportItem["snapshot"]["images"], language: LanguageValue) {
  return images.filter((image) => !image.language || language === "both" || image.language === language);
}

function PaperQuestion({ item, model }: { item: ExportItem; model: ExportModel }) {
  const s = item.snapshot;
  const isMcq = s.questionType.isMcq || s.mcqOptions.length > 0;
  const images = visibleImages(s.images, model.language);

  return (
    <article className="break-inside-avoid py-4">
      <div className="flex items-start gap-2.5 sm:gap-3">
        <span className="w-7 shrink-0 text-sm font-bold text-slate-900 sm:text-[15px]">{item.label}.</span>
        <div className="min-w-0 flex-1 space-y-2.5">
          <TextBlocks
            blocks={snapshotStemBlocks(s, model.language)}
            className="text-[15px] font-medium leading-relaxed"
          />

          {images.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {images.map((image, index) => (
                <figure key={`${image.url}-${index}`} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={image.caption || "Question diagram"}
                    className="mx-auto max-h-64 w-auto max-w-full object-contain"
                  />
                  {image.caption ? (
                    <figcaption className="border-t border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-500">
                      {image.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          ) : null}

          {isMcq ? (
            <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
              {s.mcqOptions.map((option) => (
                <div key={option.label} className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-[11px] font-bold text-indigo-700">
                    {option.label}
                  </span>
                  <TextBlocks blocks={pickBlocks(option.text, model.language)} className="min-w-0 flex-1 text-sm" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {s.structuredParts.map((part) => (
                <div key={part.partLabel} className="flex items-start gap-2 text-sm">
                  <span className="w-7 shrink-0 font-semibold text-slate-600">({part.partLabel})</span>
                  <TextBlocks blocks={pickBlocks(part.text, model.language)} className="min-w-0 flex-1" />
                  <span className="shrink-0 text-xs font-semibold text-indigo-700">({part.marks})</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <span className="shrink-0 whitespace-nowrap text-xs font-bold text-indigo-700 sm:text-[13px]">
          [{item.marks} {item.marks === 1 ? "mark" : "marks"}]
        </span>
      </div>
    </article>
  );
}

function AnswerItem({ item, model }: { item: ExportItem; model: ExportModel }) {
  const s = item.snapshot;
  const isMcq = s.questionType.isMcq || s.mcqOptions.length > 0;

  if (isMcq) {
    const correct = s.mcqOptions.find((option) => option.isCorrect);
    const explanation = snapshotExplanationBlocks(s, model.language);
    return (
      <article className="break-inside-avoid border-b border-slate-200 py-4 last:border-b-0">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <span className="w-7 shrink-0 text-sm font-bold text-slate-900">{item.label}.</span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-slate-900">
              Q{item.label}:
              <span className="inline-flex min-w-7 items-center justify-center rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-800">
                {correct?.label ?? "—"}
              </span>
            </p>
            {correct ? (
              <TextBlocks blocks={pickBlocks(correct.text, model.language)} className="text-sm" />
            ) : (
              <p className="text-sm italic text-slate-500">No correct option was marked.</p>
            )}
            {explanation.length > 0 ? (
              <div className="rounded-lg border-l-[3px] border-slate-300 bg-slate-50 px-3 py-2">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Explanation</p>
                <TextBlocks blocks={explanation} className="text-sm" />
              </div>
            ) : null}
          </div>
          <span className="shrink-0 text-xs font-bold text-indigo-700">[{item.marks}]</span>
        </div>
      </article>
    );
  }

  return (
    <article className="break-inside-avoid border-b border-slate-200 py-4 last:border-b-0">
      <div className="flex items-start gap-2.5 sm:gap-3">
        <span className="w-7 shrink-0 text-sm font-bold text-slate-900">{item.label}.</span>
        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-sm font-bold text-slate-800">{s.questionType.name} · Model answer</p>
          {s.structuredParts.map((part) => {
            const answerBlocks = pickBlocks(part.answer, model.language);
            return (
              <div key={part.partLabel} className="flex items-start gap-2">
                <span className="w-10 shrink-0 text-sm font-bold text-slate-700">
                  {item.label}({part.partLabel})
                </span>
                <div className="min-w-0 flex-1">
                  {answerBlocks.length > 0 ? (
                    <TextBlocks blocks={answerBlocks} className="text-sm" />
                  ) : (
                    <p className="text-sm italic text-slate-500">Model answer not provided.</p>
                  )}
                </div>
                <span className="shrink-0 text-xs font-semibold text-indigo-700">[{part.marks}]</span>
              </div>
            );
          })}
        </div>
        <span className="shrink-0 text-xs font-bold text-indigo-700">[{item.marks}]</span>
      </div>
    </article>
  );
}

/** On-screen preview that mirrors the PDF export. It reads only the frozen snapshots in the model. */
export function DocumentPreview({ model }: { model: ExportModel }) {
  const isKey = model.kind === "answers";
  const instructionBlocks = pickBlocks(
    { en: model.instructionsEn, ta: model.instructionsTa },
    model.language
  );
  const subjectParts: string[] = [];
  if (model.language !== "ta") subjectParts.push(model.subjectEn);
  if (model.language !== "en" && model.subjectTa) subjectParts.push(model.subjectTa);
  if (subjectParts.length === 0) subjectParts.push(model.subjectEn);

  return (
    <div className="mx-auto w-full max-w-[840px] rounded-lg bg-white px-5 py-7 text-slate-900 shadow-xl ring-1 ring-slate-900/5 sm:px-10 sm:py-10">
      <header className="border-b-2 border-slate-800 pb-4">
        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-700">
          {isKey ? "Answer Key · Teacher Copy" : "Question Paper"}
        </span>
        <h2 className="mt-2 text-balance text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-[1.7rem]">
          {isKey ? "Answer Key — " : ""}
          {model.title}
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          {subjectParts.map((part, index) => (
            <span key={index}>
              {index > 0 ? <span className="mx-2 text-slate-400">·</span> : null}
              <span className={part === model.subjectTa && model.subjectTa ? "font-tamil" : undefined}>{part}</span>
            </span>
          ))}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {!isKey ? (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
              Time <strong className="ml-1 text-slate-900">{formatDuration(model.durationMinutes)}</strong>
            </span>
          ) : null}
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
            Total Marks <strong className="ml-1 text-slate-900">{model.totalMarks}</strong>
          </span>
          {isKey ? (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
              Sections <strong className="ml-1 text-slate-900">{model.sections.length}</strong>
            </span>
          ) : null}
        </div>
        {!isKey && instructionBlocks.length > 0 ? (
          <div className="mt-4 rounded-lg border border-slate-200 border-l-4 border-l-indigo-500 bg-indigo-50/40 px-3.5 py-2.5">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-indigo-700">Instructions</p>
            <TextBlocks blocks={instructionBlocks} className="text-sm" mutedClass="border-l-2 border-indigo-200 pl-2.5 text-slate-600" />
          </div>
        ) : null}
      </header>

      {model.sections.length === 0 ? (
        <p className="py-8 text-center text-sm italic text-slate-500">This paper has no questions.</p>
      ) : (
        model.sections.map((section, sectionIndex) => (
          <section key={`${section.title}-${sectionIndex}`} className="mt-5">
            <h3 className="mb-1 rounded-md border-l-4 border-indigo-600 bg-slate-100 px-3 py-1.5 text-base font-bold text-slate-800">
              {section.title}
            </h3>
            <div className="divide-y divide-slate-200">
              {section.items.map((item) =>
                isKey ? (
                  <AnswerItem key={`${item.label}-${item.snapshot.questionId}`} item={item} model={model} />
                ) : (
                  <PaperQuestion key={`${item.label}-${item.snapshot.questionId}`} item={item} model={model} />
                )
              )}
            </div>
          </section>
        ))
      )}

      <p className="mt-6 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {isKey ? "End of answer key" : "End of question paper"}
      </p>

      {isKey ? (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <CheckCircle2 className="h-3.5 w-3.5" /> Includes correct MCQ options and structured model answers
        </p>
      ) : model.sections.some((section) => section.items.some((item) => item.snapshot.images.length > 0)) ? (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ImageIcon className="h-3.5 w-3.5" /> Images are embedded in PDF and Word exports
        </p>
      ) : null}
    </div>
  );
}
