import { CheckCircle2, ImageIcon, Languages, ListTree } from "lucide-react";
import type { LanguageBlock } from "@/lib/export-model";
import { pickBlocks } from "@/lib/export-model";
import { DIFFICULTY_META, getTranslation } from "@/lib/question-utils";
import type { QuestionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

function BilingualText({
  en,
  ta,
  className,
  size = "base",
}: {
  en: string | null | undefined;
  ta: string | null | undefined;
  className?: string;
  size?: "sm" | "base";
}) {
  const blocks: LanguageBlock[] = pickBlocks({ en: en ?? null, ta: ta ?? null }, "both");
  if (blocks.length === 0) return null;
  return (
    <div className={cn("space-y-1.5", className)}>
      {blocks.map((block, index) => (
        <p
          key={index}
          lang={block.lang}
          className={cn(
            "whitespace-pre-wrap break-words leading-relaxed",
            size === "sm" ? "text-sm" : "text-[0.95rem]",
            block.lang === "ta" && "font-tamil",
            block.alt && "border-l-2 border-indigo-200 pl-3 text-muted-foreground dark:border-indigo-800"
          )}
        >
          {block.text}
        </p>
      ))}
    </div>
  );
}

function LanguageTag({ lang }: { lang: "en" | "ta" }) {
  return (
    <span className="inline-flex h-5 items-center rounded bg-muted px-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
      {lang === "ta" ? "தமிழ்" : "EN"}
    </span>
  );
}

function StemBlock({ en, ta, label }: { en?: string | null; ta?: string | null; label?: string }) {
  const blocks: LanguageBlock[] = pickBlocks({ en: en ?? null, ta: ta ?? null }, "both");
  if (blocks.length === 0) return null;
  return (
    <div className="space-y-2.5">
      {label ? <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p> : null}
      {blocks.map((block, index) => (
        <div key={index} className={cn("flex gap-2.5", block.alt && "rounded-lg border-l-[3px] border-indigo-200 bg-indigo-50/40 py-2 pl-3 pr-2 dark:border-indigo-800 dark:bg-indigo-950/30")}>
          <div className="pt-0.5">
            <LanguageTag lang={block.lang} />
          </div>
          <p
            lang={block.lang}
            className={cn(
              "min-w-0 flex-1 whitespace-pre-wrap break-words text-[0.95rem] font-medium leading-relaxed text-foreground",
              block.lang === "ta" && "font-tamil"
            )}
          >
            {block.text}
          </p>
        </div>
      ))}
    </div>
  );
}

function AnswerBlock({ en, ta }: { en?: string | null; ta?: string | null }) {
  const blocks: LanguageBlock[] = pickBlocks({ en: en ?? null, ta: ta ?? null }, "both");
  if (blocks.length === 0) {
    return <p className="text-sm italic text-muted-foreground">Model answer not provided.</p>;
  }
  return (
    <div className="space-y-2">
      {blocks.map((block, index) => (
        <div key={index} className="flex gap-2.5">
          <div className="pt-0.5">
            <LanguageTag lang={block.lang} />
          </div>
          <p
            lang={block.lang}
            className={cn(
              "min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground",
              block.lang === "ta" && "font-tamil"
            )}
          >
            {block.text}
          </p>
        </div>
      ))}
    </div>
  );
}

export function QuestionPreview({
  question,
  showAnswers = true,
  className,
}: {
  question: QuestionDTO;
  showAnswers?: boolean;
  className?: string;
}) {
  const diff = DIFFICULTY_META[question.difficulty];
  const en = getTranslation(question.translations, "en");
  const ta = getTranslation(question.translations, "ta");
  const isMcq = question.questionType.isMcq;
  const options = [...question.mcqOptions].sort((a, b) => a.order - b.order);
  const parts = [...question.structuredParts].sort((a, b) => a.order - b.order);
  const images = [...question.images].sort((a, b) => a.order - b.order);

  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge>{question.questionType.name}</Badge>
        <Badge variant="outline">Q{question.questionNo}</Badge>
        <Badge variant="muted" className={diff.badge}>
          {diff.label}
        </Badge>
        <Badge variant="secondary">
          {question.marks} {question.marks === 1 ? "mark" : "marks"}
        </Badge>
        {question.paper?.subject ? <Badge variant="info">{question.paper.subject.nameEn}</Badge> : null}
      </div>

      <StemBlock en={en?.questionText} ta={ta?.questionText} />

      {images.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((image) => (
            <figure key={image.id} className="overflow-hidden rounded-xl border bg-muted/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.imageUrl}
                alt={image.caption || "Question diagram"}
                className="max-h-72 w-full object-contain"
                loading="lazy"
              />
              {(image.caption || image.language) ? (
                <figcaption className="flex items-center gap-2 border-t bg-card px-3 py-2 text-xs text-muted-foreground">
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1">{image.caption}</span>
                  {image.language ? (
                    <Badge variant="muted" className="text-[10px]">
                      {image.language === "ta" ? "தமிழ்" : "EN"}
                    </Badge>
                  ) : null}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}

      {isMcq && options.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Options</p>
          <ol className="space-y-2">
            {options.map((option) => {
              const correct = showAnswers && option.isCorrect;
              return (
                <li
                  key={option.id}
                  className={cn(
                    "flex gap-3 rounded-xl border p-3 transition-colors",
                    correct
                      ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30"
                      : "bg-card"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                      correct
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-border bg-muted text-muted-foreground"
                    )}
                  >
                    {option.label}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <BilingualText
                      size="sm"
                      en={getTranslation(option.translations, "en")?.optionText}
                      ta={getTranslation(option.translations, "ta")?.optionText}
                    />
                    {correct ? (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct answer
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {!isMcq && parts.length > 0 ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sub-parts</p>
          {parts.map((part) => {
            const pEn = getTranslation(part.translations, "en");
            const pTa = getTranslation(part.translations, "ta");
            const aEn = getTranslation(part.answers, "en");
            const aTa = getTranslation(part.answers, "ta");
            return (
              <div key={part.id} className="rounded-xl border bg-card">
                <div className="flex gap-3 p-3 sm:p-4">
                  <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 px-1.5 text-xs font-bold text-primary">
                    ({part.partLabel})
                  </span>
                  <div className="min-w-0 flex-1">
                    <StemBlock en={pEn?.partText} ta={pTa?.partText} />
                  </div>
                  <span className="shrink-0 text-xs font-bold text-primary">
                    {part.marks} {part.marks === 1 ? "mark" : "marks"}
                  </span>
                </div>
                {showAnswers ? (
                  <div className="border-t bg-muted/30 p-3 sm:px-4 sm:py-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Model answer
                    </p>
                    <AnswerBlock en={aEn?.answerText} ta={aTa?.answerText} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {isMcq && showAnswers && (en?.explanation || ta?.explanation) ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 dark:border-sky-900 dark:bg-sky-950/30">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
            Explanation
          </p>
          <AnswerBlock en={en?.explanation} ta={ta?.explanation} />
        </div>
      ) : null}

      {question.topics.length > 0 || question.tags.length > 0 ? (
        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:flex-wrap sm:items-start">
          {question.topics.length > 0 ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <ListTree className="h-3.5 w-3.5" /> Topics:
              </span>
              {question.topics.map(({ topic }) => (
                <Badge key={topic.id} variant="secondary">
                  {topic.nameEn}
                </Badge>
              ))}
            </div>
          ) : null}
          {question.tags.length > 0 ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Languages className="h-3.5 w-3.5" /> Tags:
              </span>
              {question.tags.map(({ tag }) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
