import type { Metadata } from "next";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { questionInclude, serializeQuestion } from "@/lib/serializers";
import { formatDateTime } from "@/lib/question-utils";
import { DIFFICULTY_META } from "@/lib/question-utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import {
  ArrowRight,
  BookOpen,
  CircleHelp,
  Clock,
  FilePlus2,
  Files,
  FolderOpen,
  Library,
  Plus,
  Sparkles,
  Wand2,
} from "lucide-react";

export const metadata: Metadata = { title: "Dashboard" };

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const STAT_STYLES = [
  { icon: Library, tile: "from-indigo-500 to-blue-600", href: "/questions" },
  { icon: FolderOpen, tile: "from-amber-500 to-orange-600", href: "/papers" },
  { icon: Files, tile: "from-violet-500 to-fuchsia-600", href: "/generated-papers" },
  { icon: BookOpen, tile: "from-emerald-500 to-teal-600", href: "/subjects" },
];

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const generatedWhere = user.role === "ADMIN" ? {} : { createdBy: user.id };

  const [
    questionCount,
    paperCount,
    generatedCount,
    subjectCount,
    typeCount,
    recentQuestions,
    recentGenerated,
    subjectRows,
  ] = await Promise.all([
    prisma.question.count({ where: { deletedAt: null } }),
    prisma.paper.count(),
    prisma.generatedPaper.count({ where: generatedWhere }),
    prisma.subject.count(),
    prisma.questionType.count(),
    prisma.question.findMany({
      where: { deletedAt: null },
      include: questionInclude,
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.generatedPaper.findMany({
      where: generatedWhere,
      include: {
        subject: { select: { id: true, nameEn: true, nameTa: true, code: true } },
        _count: { select: { questions: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.subject.findMany({
      orderBy: { nameEn: "asc" },
      include: { _count: { select: { topics: true, papers: true, generatedPapers: true } } },
    }),
  ]);

  const questions = recentQuestions.map(serializeQuestion);
  const firstName = (user.name ?? "Teacher").split(" ")[0];
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const stats = [
    {
      label: "Questions in bank",
      value: questionCount,
      note: `Across ${subjectCount} subject${subjectCount === 1 ? "" : "s"}`,
      href: "/questions",
    },
    {
      label: "Past papers",
      value: paperCount,
      note: "Paper contexts for questions",
      href: "/papers",
    },
    {
      label: "Generated papers",
      value: generatedCount,
      note: user.role === "ADMIN" ? "All users' frozen papers" : "Frozen snapshots you created",
      href: "/generated-papers",
    },
    {
      label: "Subjects",
      value: subjectCount,
      note: `${typeCount} question type${typeCount === 1 ? "" : "s"} available`,
      href: user.role === "ADMIN" ? "/subjects" : "/questions",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-6 text-white shadow-card sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-fuchsia-400/20 blur-2xl" aria-hidden="true" />
        <div className="bg-grid-soft pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-50">
              <Sparkles className="h-3.5 w-3.5" /> {today}
            </p>
            <h1 className="mt-4 text-balance text-2xl font-bold tracking-tight sm:text-3xl lg:text-[2rem]">
              {greeting()}, {firstName}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-indigo-100 sm:text-base">
              {questionCount === 0
                ? "Start by adding your first bilingual question. You can then assemble papers and export them as PDF or Word."
                : `Your bank has ${questionCount} question${questionCount === 1 ? "" : "s"}. Pick questions from the bank and assemble a fresh paper in minutes.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button asChild size="lg" className="bg-white text-indigo-700 shadow-lg shadow-indigo-950/20 hover:bg-indigo-50">
                <Link href="/generated-papers/new">
                  <Wand2 /> Generate a paper
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link href="/questions/new">
                  <Plus /> Add question
                </Link>
              </Button>
            </div>
          </div>
          <div className="hidden shrink-0 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm xl:block">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <FilePlus2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Quick workflow</p>
                <p className="text-xs text-indigo-100">Bank → Build → Export</p>
              </div>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-indigo-50">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">1</span>
                <Link href="/questions/new" className="hover:underline">Enter a bilingual question</Link>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">2</span>
                <Link href="/generated-papers/new" className="hover:underline">Select and arrange questions</Link>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">3</span>
                <span>Export PDF or Word, with answer key</span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section aria-label="Overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const style = STAT_STYLES[index];
          const Icon = style.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-start justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${style.tile} text-white shadow-md`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground/50 transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <p className="mt-4 text-3xl font-bold tracking-tight text-foreground">{stat.value}</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">{stat.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{stat.note}</p>
            </Link>
          );
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="shadow-soft xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>Recently added questions</CardTitle>
              <CardDescription>The newest entries in the shared question bank.</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/questions">
                View all <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {questions.length === 0 ? (
              <EmptyState
                compact
                icon={CircleHelp}
                title="No questions yet"
                description="Add your first bilingual question to get started."
                action={
                  <Button asChild>
                    <Link href="/questions/new">
                      <Plus /> Add your first question
                    </Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y">
                {questions.map((q) => {
                  const en = q.translations.find((t) => t.language === "en")?.questionText;
                  const ta = q.translations.find((t) => t.language === "ta")?.questionText;
                  const diff = DIFFICULTY_META[q.difficulty];
                  return (
                    <li key={q.id} className="py-3.5 first:pt-0 last:pb-0">
                      <Link href={`/questions/${q.id}`} className="group block rounded-lg">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge>{q.questionType.name}</Badge>
                          <Badge variant="outline">Q{q.questionNo}</Badge>
                          <Badge variant="muted" className={diff.badge}>
                            {diff.label}
                          </Badge>
                          <span className="ml-auto text-xs font-semibold text-primary">
                            {q.marks} {q.marks === 1 ? "mark" : "marks"}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary">
                          {en || ta}
                        </p>
                        {en && ta ? (
                          <p className="font-tamil mt-0.5 line-clamp-1 text-sm text-muted-foreground">{ta}</p>
                        ) : null}
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {q.paper.subject?.nameEn} · {q.paper.year} · {q.paper.term} · {q.paper.paperName}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {questions.length > 0 ? (
              <Button asChild variant="outline" className="mt-4 w-full sm:hidden">
                <Link href="/questions">
                  View all questions <ArrowRight />
                </Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="shadow-soft">
            <CardHeader className="pb-4">
              <CardTitle>Recent generated papers</CardTitle>
              <CardDescription>Frozen snapshots, ready to export.</CardDescription>
            </CardHeader>
            <CardContent>
              {recentGenerated.length === 0 ? (
                <EmptyState
                  compact
                  icon={Files}
                  title="No generated papers yet"
                  description="Assemble your first paper from the question bank."
                  action={
                    <Button asChild size="sm">
                      <Link href="/generated-papers/new">
                        <Wand2 /> Generate paper
                      </Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="space-y-3">
                  {recentGenerated.map((paper) => (
                    <li key={paper.id}>
                      <Link
                        href={`/generated-papers/${paper.id}`}
                        className="block rounded-xl border p-3.5 transition hover:border-primary/40 hover:bg-accent/50"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-semibold leading-snug text-foreground">{paper.title}</p>
                          <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{paper.subject.nameEn}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <span className="text-primary">{paper.totalMarks}</span> marks
                          </span>
                          <span>{paper._count.questions} questions</span>
                          {paper.durationMinutes ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {paper.durationMinutes} min
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader className="pb-4">
              <CardTitle>Subjects at a glance</CardTitle>
              <CardDescription>Question contexts grouped by subject.</CardDescription>
            </CardHeader>
            <CardContent>
              {subjectRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No subjects yet. {user.role === "ADMIN" ? "Create one from the Subjects page." : "Ask an admin to add subjects."}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {subjectRows.map((subject) => (
                    <li key={subject.id} className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{subject.nameEn}</p>
                        {subject.nameTa ? <p className="font-tamil truncate text-xs text-muted-foreground">{subject.nameTa}</p> : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                        <Badge variant="secondary">{subject.code}</Badge>
                        <span>{subject._count.papers} papers</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
