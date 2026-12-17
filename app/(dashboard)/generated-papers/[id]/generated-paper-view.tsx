"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  FileDown,
  FileText,
  Files,
  KeyRound,
  Languages,
  ListChecks,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { GeneratedPaperDTO, LanguageValue, NumberingValue } from "@/lib/types";
import { buildExportModel } from "@/lib/export-model";
import { downloadFromApi, errorMessage } from "@/lib/client";
import { LANGUAGE_LABELS, formatDateTime } from "@/lib/question-utils";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { DocumentPreview } from "@/components/generated-papers/document-preview";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ViewKind = "paper" | "answers";

function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  disabled,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; className?: string }[];
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex rounded-lg border bg-muted p-0.5">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              option.className
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function GeneratedPaperView({ paper }: { paper: GeneratedPaperDTO }) {
  const initialLanguage: LanguageValue = ["en", "ta", "both"].includes(paper.language)
    ? (paper.language as LanguageValue)
    : "both";
  const initialNumbering: NumberingValue = paper.numberingMode === "preserve" ? "preserve" : "auto";

  const [language, setLanguage] = React.useState<LanguageValue>(initialLanguage);
  const [numbering, setNumbering] = React.useState<NumberingValue>(initialNumbering);
  const [view, setView] = React.useState<ViewKind>("paper");
  const [exporting, setExporting] = React.useState<string | null>(null);

  const models = React.useMemo(
    () => ({
      paper: buildExportModel(paper, "paper", language, numbering),
      answers: buildExportModel(paper, "answers", language, numbering),
    }),
    [paper, language, numbering]
  );

  const questionCount = paper.questions.length;
  const subjectName = paper.subject?.nameEn ?? "Subject";

  const exportFile = async (key: string, url: string, fallbackName: string) => {
    if (exporting) return;
    setExporting(key);
    try {
      const filename = await downloadFromApi(url, fallbackName);
      toast.success("Export ready", { description: filename });
    } catch (error) {
      toast.error("Export failed", { description: errorMessage(error) });
    } finally {
      setExporting(null);
    }
  };

  const base = `/api/generated-papers/${paper.id}/export`;
  const query = `language=${language}&numbering=${numbering}`;
  const pdfBusy = exporting === "pdf-paper" || exporting === "pdf-answers";
  const docxBusy = Boolean(exporting?.startsWith("docx"));
  const anyBusy = Boolean(exporting);
  const stem = `${subjectName}-${paper.title}`;

  return (
    <div>
      <PageHeader
        eyebrow="Generated paper"
        title={paper.title}
        description={`${subjectName}${paper.subject?.nameTa ? ` (${paper.subject.nameTa})` : ""} · Created ${formatDateTime(paper.createdAt)}${paper.creator ? ` by ${paper.creator.name}` : ""}`}
        actions={
          <Button asChild variant="outline">
            <Link href="/generated-papers">
              <ArrowLeft /> All generated papers
            </Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Frozen snapshot</p>
            <p className="mt-0.5 leading-relaxed">
              Preview and exports read the snapshot saved when this paper was generated. Later edits to source
              questions do not change it.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white/70 px-2.5 py-1.5 font-semibold dark:border-indigo-800 dark:bg-indigo-950/50">
            <ListChecks className="h-3.5 w-3.5" /> {questionCount} questions
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white/70 px-2.5 py-1.5 font-semibold dark:border-indigo-800 dark:bg-indigo-950/50">
            <Files className="h-3.5 w-3.5" /> {paper.sections.length} sections
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white/70 px-2.5 py-1.5 font-semibold dark:border-indigo-800 dark:bg-indigo-950/50">
            <Clock className="h-3.5 w-3.5" /> {paper.durationMinutes ? `${paper.durationMinutes} min` : "No limit"}
          </span>
        </div>
      </div>

      <Card className="mb-6 shadow-soft">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-6">
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Languages className="h-3.5 w-3.5" /> Language
                </p>
                <Segmented
                  ariaLabel="Export language"
                  value={language}
                  onChange={setLanguage}
                  disabled={anyBusy}
                  options={[
                    { value: "en", label: "English" },
                    { value: "ta", label: "தமிழ்", className: "font-tamil" },
                    { value: "both", label: "English + Tamil" },
                  ]}
                />
                <p className="text-[11px] text-muted-foreground">{LANGUAGE_LABELS[language]}</p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Numbering</p>
                <Segmented
                  ariaLabel="Question numbering"
                  value={numbering}
                  onChange={setNumbering}
                  disabled={anyBusy}
                  options={[
                    { value: "auto", label: "Auto 1, 2, 3…" },
                    { value: "preserve", label: "Original numbers" },
                  ]}
                />
                <p className="text-[11px] text-muted-foreground">
                  {numbering === "auto" ? "Continuous numbering across sections" : "Uses each question's source number"}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap xl:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  void exportFile("pdf-paper", `${base}/pdf?type=paper&${query}`, `${stem}-question-paper-${language}.pdf`)
                }
                loading={exporting === "pdf-paper"}
                disabled={anyBusy}
              >
                {exporting !== "pdf-paper" ? <FileDown /> : null}
                Question paper PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  void exportFile("pdf-answers", `${base}/pdf?type=answers&${query}`, `${stem}-answer-key-${language}.pdf`)
                }
                loading={exporting === "pdf-answers"}
                disabled={anyBusy}
              >
                {exporting !== "pdf-answers" ? <KeyRound /> : null}
                Answer key PDF
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" disabled={anyBusy} aria-busy={docxBusy || undefined}>
                    {docxBusy ? <Loader2 className="animate-spin" /> : <FileText />}
                    Word (.docx)
                    {!docxBusy ? <ChevronDown /> : null}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel>Editable Word document</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() =>
                      void exportFile(
                        "docx-paper",
                        `${base}/docx?type=paper&${query}`,
                        `${stem}-question-paper-${language}.docx`
                      )
                    }
                  >
                    <FileText /> Question paper only
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      void exportFile(
                        "docx-answers",
                        `${base}/docx?type=answers&${query}`,
                        `${stem}-answer-key-${language}.docx`
                      )
                    }
                  >
                    <KeyRound /> Answer key only
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      void exportFile(
                        "docx-both",
                        `${base}/docx?type=both&${query}`,
                        `${stem}-question-paper-and-answer-key-${language}.docx`
                      )
                    }
                  >
                    <Files /> Both, in one file
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          {pdfBusy ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering PDF with embedded fonts and images. This can
              take a few seconds…
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Tabs value={view} onValueChange={(value) => setView(value as ViewKind)}>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="paper">
              <FileText className="h-4 w-4" /> Question paper
            </TabsTrigger>
            <TabsTrigger value="answers">
              <KeyRound className="h-4 w-4" /> Answer key
            </TabsTrigger>
          </TabsList>
          <p className="text-xs text-muted-foreground">
            On-screen preview · {LANGUAGE_LABELS[language]} ·{" "}
            {numbering === "auto" ? "auto numbering" : "original numbering"}
          </p>
        </div>

        <TabsContent value="paper" className="mt-0">
          <div className="rounded-xl border bg-slate-100/80 p-2.5 sm:p-6 dark:bg-slate-900/50">
            <DocumentPreview model={models.paper} />
          </div>
        </TabsContent>
        <TabsContent value="answers" className="mt-0">
          <div className="rounded-xl border bg-slate-100/80 p-2.5 sm:p-6 dark:bg-slate-900/50">
            <DocumentPreview model={models.answers} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
