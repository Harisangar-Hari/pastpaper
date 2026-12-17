import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { canManage } from "@/lib/api";
import { getQuestionRow } from "@/lib/questions-server";
import { serializeQuestion } from "@/lib/serializers";
import { formatDateTime } from "@/lib/question-utils";
import { PageHeader } from "@/components/page-header";
import { QuestionPreview } from "@/components/questions/question-preview";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, FileText, Info, Pencil, ShieldCheck, UserRound } from "lucide-react";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = await getQuestionRow(id);
  if (!row) return { title: "Question not found" };
  return { title: `Question ${row.questionNo}` };
}

export default async function QuestionDetailPage({ params }: Props) {
  const { id } = await params;
  const [user, row] = await Promise.all([getSessionUser(), getQuestionRow(id)]);
  if (!row) notFound();
  const question = serializeQuestion(row);
  const editable = user ? canManage(question.createdBy, { id: user.id, role: user.role }) : false;
  const usageCount = question._count?.generatedPaperQuestions ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Question Bank"
        title={`Question ${question.questionNo} · ${question.questionType.name}`}
        description={`${question.paper.subject?.nameEn ?? "Subject"} · ${question.paper.year} · ${question.paper.term} · ${question.paper.paperName}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/questions">
                <ArrowLeft /> Back to bank
              </Link>
            </Button>
            {editable ? (
              <Button asChild>
                <Link href={`/questions/${question.id}/edit`}>
                  <Pencil /> Edit question
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="shadow-soft">
          <CardContent className="p-5 sm:p-6">
            <QuestionPreview question={question} showAnswers />
          </CardContent>
        </Card>

        <aside className="space-y-5">
          <Card className="shadow-soft">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" /> Source paper
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Paper</p>
                <p className="mt-0.5 font-semibold text-foreground">{question.paper.paperName}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Subject</p>
                  <p className="mt-0.5 text-foreground">{question.paper.subject?.nameEn}</p>
                  {question.paper.subject?.nameTa ? (
                    <p className="font-tamil text-xs text-muted-foreground">{question.paper.subject.nameTa}</p>
                  ) : null}
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Year / term</p>
                  <p className="mt-0.5 text-foreground">
                    {question.paper.year} · {question.paper.term}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Model type</p>
                  <p className="mt-0.5 text-foreground">{question.paper.modelType ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Language</p>
                  <p className="mt-0.5 text-foreground">{question.paper.language ?? "—"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <UserRound className="h-4 w-4 text-primary" /> Record
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Created by</span>
                <span className="font-medium text-foreground">{question.creator?.name ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Added</span>
                <span className="font-medium text-foreground">{formatDateTime(question.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Last updated</span>
                <span className="font-medium text-foreground">{formatDateTime(question.updatedAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Question ID</span>
                <span className="font-mono text-xs text-muted-foreground">{question.id.slice(0, 10)}…</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Bilingual</span>
                <Badge variant="secondary">
                  {["en", "ta"].filter((lang) => question.translations.some((t) => t.language === lang && t.questionText.trim())).length} language(s)
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className={usageCount > 0 ? "border-indigo-200 bg-indigo-50/60 shadow-soft dark:border-indigo-900 dark:bg-indigo-950/30" : "shadow-soft"}>
            <CardContent className="flex gap-3 p-4 text-sm">
              {usageCount > 0 ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              <div>
                {usageCount > 0 ? (
                  <>
                    <p className="font-semibold text-foreground">Frozen in {usageCount} generated paper(s)</p>
                    <p className="mt-1 text-muted-foreground">
                      Those papers use a snapshot taken at generation time. Editing or deleting this question will not
                      change them.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-foreground">Not used in a generated paper yet</p>
                    <p className="mt-1 text-muted-foreground">
                      Select it in the paper builder to include it in a new generated paper.
                    </p>
                    <Button asChild size="sm" className="mt-3">
                      <Link href="/generated-papers/new">
                        <Clock className="h-3.5 w-3.5" /> Generate a paper
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
