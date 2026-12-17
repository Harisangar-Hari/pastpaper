"use client";

import * as React from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Eye,
  FilterX,
  Library,
  Loader2,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type {
  DifficultyValue,
  PaginatedQuestions,
  PaperDTO,
  QuestionDTO,
  QuestionFilters,
  QuestionTypeDTO,
  SubjectDTO,
  TopicDTO,
} from "@/lib/types";
import { apiFetch, errorMessage } from "@/lib/client";
import {
  DIFFICULTY_META,
  buildTopicTree,
  flattenTopicTree,
  formatDateTime,
  getTranslation,
} from "@/lib/question-utils";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { FilterPanelSkeleton, TableSkeleton } from "@/components/skeletons";
import { QuestionPreview } from "@/components/questions/question-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const PAGE_SIZE = 10;
const ALL = "all";

function SelectFilter({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = "All",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : next)}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{placeholder}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function QuestionsBank({ userId, role }: { userId: string; role: "ADMIN" | "TEACHER" }) {
  const queryClient = useQueryClient();
  const [filters, setFilters] = React.useState<QuestionFilters>({});
  const [numeric, setNumeric] = React.useState({ yearFrom: "", yearTo: "", marksMin: "", marksMax: "" });
  const [searchInput, setSearchInput] = React.useState("");
  const deferredSearch = React.useDeferredValue(searchInput);
  const [page, setPage] = React.useState(1);
  const [showFilters, setShowFilters] = React.useState(false);
  const [previewQuestion, setPreviewQuestion] = React.useState<QuestionDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<QuestionDTO | null>(null);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiFetch<SubjectDTO[]>("/api/subjects"),
  });
  const topicsQuery = useQuery({
    queryKey: ["topics"],
    queryFn: () => apiFetch<TopicDTO[]>("/api/topics"),
  });
  const typesQuery = useQuery({
    queryKey: ["question-types"],
    queryFn: () => apiFetch<QuestionTypeDTO[]>("/api/question-types"),
  });
  const papersQuery = useQuery({
    queryKey: ["papers"],
    queryFn: () => apiFetch<PaperDTO[]>("/api/papers"),
  });
  const tagsQuery = useQuery({
    queryKey: ["tags", filters.subjectId ?? "all"],
    queryFn: () =>
      apiFetch<{ tags: string[] }>(
        `/api/tags${filters.subjectId ? `?subjectId=${encodeURIComponent(filters.subjectId)}` : ""}`
      ),
  });

  const listParams = React.useMemo(() => {
    const params = new URLSearchParams();
    if (filters.subjectId) params.set("subjectId", filters.subjectId);
    if (filters.yearFrom !== undefined) params.set("yearFrom", String(filters.yearFrom));
    if (filters.yearTo !== undefined) params.set("yearTo", String(filters.yearTo));
    if (filters.term) params.set("term", filters.term);
    if (filters.questionTypeId) params.set("questionTypeId", filters.questionTypeId);
    if (filters.topicId) params.set("topicId", filters.topicId);
    if (filters.tag) params.set("tag", filters.tag);
    if (filters.difficulty) params.set("difficulty", filters.difficulty);
    if (filters.marksMin !== undefined) params.set("marksMin", String(filters.marksMin));
    if (filters.marksMax !== undefined) params.set("marksMax", String(filters.marksMax));
    const q = deferredSearch.trim();
    if (q) params.set("q", q);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    return params.toString();
  }, [filters, deferredSearch, page]);

  const questionsQuery = useQuery({
    queryKey: ["questions", listParams],
    queryFn: () => apiFetch<PaginatedQuestions>(`/api/questions?${listParams}`),
    placeholderData: keepPreviousData,
  });

  React.useEffect(() => {
    setPage(1);
  }, [deferredSearch]);

  const subjects = subjectsQuery.data ?? [];
  const topics = topicsQuery.data ?? [];
  const types = typesQuery.data ?? [];
  const papers = papersQuery.data ?? [];
  const tags = tagsQuery.data?.tags ?? [];

  const termOptions = React.useMemo(
    () => [...new Set(papers.map((p) => p.term))].sort((a, b) => a.localeCompare(b)).map((term) => ({ value: term, label: term })),
    [papers]
  );
  const topicOptions = React.useMemo(() => {
    const relevant = topics.filter((topic) => !filters.subjectId || topic.subjectId === filters.subjectId);
    return flattenTopicTree(buildTopicTree(relevant)).map((topic) => ({
      value: topic.id,
      label: `${"— ".repeat(topic.depth)}${topic.nameEn}`,
    }));
  }, [topics, filters.subjectId]);

  const setFilter = (key: keyof QuestionFilters, value: string | number | undefined) => {
    setPage(1);
    setFilters((prev) => {
      const next = { ...prev } as Record<string, unknown>;
      if (value === "" || value === undefined) delete next[key];
      else next[key] = value;
      if (key === "subjectId") {
        delete next.topicId;
        delete next.tag;
      }
      return next as QuestionFilters;
    });
  };

  const onNumericChange = (key: "yearFrom" | "yearTo" | "marksMin" | "marksMax", raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, "").slice(0, 4);
    setNumeric((prev) => ({ ...prev, [key]: cleaned }));
    setPage(1);
    if (cleaned === "") {
      setFilter(key, "");
      return;
    }
    const value = Number(cleaned);
    const isYear = key === "yearFrom" || key === "yearTo";
    if (isYear && value >= 1990 && value <= 2100) setFilter(key, value);
    if (!isYear && value >= 0 && value <= 1000) setFilter(key, value);
  };

  const hasActiveFilters = Object.keys(filters).length > 0 || searchInput.trim() !== "";

  const clearFilters = () => {
    setFilters({});
    setSearchInput("");
    setNumeric({ yearFrom: "", yearTo: "", marksMin: "", marksMax: "" });
    setPage(1);
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/questions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Question deleted", {
        description: "It was removed from the bank. Generated papers keep their frozen copy.",
      });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete question", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const canManage = React.useCallback(
    (question: QuestionDTO) => role === "ADMIN" || question.createdBy === userId,
    [role, userId]
  );

  const columns = React.useMemo<ColumnDef<QuestionDTO>[]>(
    () => [
      {
        id: "question",
        header: "Question",
        cell: ({ row }) => {
          const q = row.original;
          const en = getTranslation(q.translations, "en")?.questionText;
          const ta = getTranslation(q.translations, "ta")?.questionText;
          return (
            <div className="min-w-0 max-w-xl">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">Q{q.questionNo}</Badge>
                {q.topics.slice(0, 2).map(({ topic }) => (
                  <Badge key={topic.id} variant="muted">
                    {topic.nameEn}
                  </Badge>
                ))}
                {q.topics.length > 2 ? <span className="text-xs text-muted-foreground">+{q.topics.length - 2}</span> : null}
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground">{en || ta}</p>
              {en && ta ? <p className="font-tamil mt-0.5 line-clamp-1 text-xs text-muted-foreground">{ta}</p> : null}
              {q.tags.length > 0 ? (
                <p className="mt-1.5 flex flex-wrap gap-1 text-[11px] text-muted-foreground">
                  {q.tags.slice(0, 4).map(({ tag }) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                  {q.tags.length > 4 ? <span>+{q.tags.length - 4}</span> : null}
                </p>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "source",
        header: "Source paper",
        cell: ({ row }) => {
          const paper = row.original.paper;
          return (
            <div className="min-w-0 max-w-[220px]">
              <p className="truncate text-sm font-medium text-foreground" title={paper.paperName}>
                {paper.paperName}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {paper.subject?.nameEn} · {paper.year} · {paper.term}
              </p>
            </div>
          );
        },
      },
      {
        id: "type",
        header: "Type",
        cell: ({ row }) => (
          <Badge variant={row.original.questionType.isMcq ? "info" : "secondary"}>
            {row.original.questionType.name}
          </Badge>
        ),
      },
      {
        id: "marks",
        header: "Marks",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-sm font-semibold text-foreground">{row.original.marks}</span>
        ),
      },
      {
        id: "difficulty",
        header: "Difficulty",
        cell: ({ row }) => {
          const diff = DIFFICULTY_META[row.original.difficulty];
          return (
            <Badge variant="outline" className={diff.badge}>
              {diff.label}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const q = row.original;
          return (
            <div className="flex items-center justify-end gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setPreviewQuestion(q)}
                aria-label={`Preview question ${q.questionNo}`}
                title="Preview"
              >
                <Eye />
              </Button>
              {canManage(q) ? (
                <>
                  <Button asChild variant="ghost" size="icon-sm" title="Edit">
                    <Link href={`/questions/${q.id}/edit`} aria-label={`Edit question ${q.questionNo}`}>
                      <Pencil />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeleteTarget(q)}
                    aria-label={`Delete question ${q.questionNo}`}
                    title="Delete"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950"
                  >
                    <Trash2 />
                  </Button>
                </>
              ) : null}
            </div>
          );
        },
      },
    ],
    [canManage]
  );

  const items = questionsQuery.data?.items ?? [];
  const table = useReactTable({
    data: items,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  });

  const total = questionsQuery.data?.total ?? 0;
  const totalPages = questionsQuery.data?.totalPages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const metaLoading =
    (subjectsQuery.isLoading || topicsQuery.isLoading || typesQuery.isLoading || papersQuery.isLoading) &&
    !questionsQuery.data;
  const isRefreshing = questionsQuery.isFetching && !questionsQuery.isLoading;

  React.useEffect(() => {
    if (questionsQuery.data && questionsQuery.data.items.length === 0 && page > 1 && !questionsQuery.isFetching) {
      setPage((p) => Math.max(1, p - 1));
    }
  }, [questionsQuery.data, questionsQuery.isFetching, page]);

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Question Bank"
        description="Search every bilingual question by subject, year, term, type, topic, tag, difficulty, marks or text."
        actions={
          <Button asChild>
            <Link href="/questions/new">
              <Plus /> Add question
            </Link>
          </Button>
        }
      />

      {metaLoading ? (
        <FilterPanelSkeleton />
      ) : (
        <Card className="mb-5 shadow-soft">
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
              <div className="min-w-0 flex-1 space-y-2">
                <Label htmlFor="bank-search">Search question text (English + Tamil)</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    id="bank-search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="e.g. projectile, velocity, எறிபொருள்…"
                    className="pl-10 pr-10"
                  />
                  {searchInput ? (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="lg:hidden"
                  onClick={() => setShowFilters((value) => !value)}
                  aria-expanded={showFilters}
                  aria-controls="bank-filters"
                >
                  <SlidersHorizontal /> Filters
                  {hasActiveFilters ? (
                    <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                      {Object.keys(filters).length + (searchInput.trim() ? 1 : 0)}
                    </span>
                  ) : null}
                </Button>
                {hasActiveFilters ? (
                  <Button type="button" variant="ghost" onClick={clearFilters} className="hidden lg:inline-flex">
                    <FilterX /> Clear filters
                  </Button>
                ) : null}
              </div>
            </div>

            <div
              id="bank-filters"
              className={cn(
                "mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
                !showFilters && "hidden lg:grid"
              )}
            >
              <SelectFilter
                id="filter-subject"
                label="Subject"
                value={filters.subjectId ?? ""}
                onChange={(value) => setFilter("subjectId", value)}
                options={subjects.map((s) => ({ value: s.id, label: `${s.nameEn} (${s.code})` }))}
                placeholder="All subjects"
              />
              <SelectFilter
                id="filter-term"
                label="Term / model"
                value={filters.term ?? ""}
                onChange={(value) => setFilter("term", value)}
                options={termOptions}
                placeholder="All terms"
              />
              <SelectFilter
                id="filter-type"
                label="Question type"
                value={filters.questionTypeId ?? ""}
                onChange={(value) => setFilter("questionTypeId", value)}
                options={types.map((t) => ({ value: t.id, label: `${t.name}${t.isMcq ? " (MCQ)" : ""}` }))}
                placeholder="All types"
              />
              <SelectFilter
                id="filter-topic"
                label="Topic (includes subtopics)"
                value={filters.topicId ?? ""}
                onChange={(value) => setFilter("topicId", value)}
                options={topicOptions}
                placeholder="All topics"
              />
              <SelectFilter
                id="filter-tag"
                label="Tag"
                value={filters.tag ?? ""}
                onChange={(value) => setFilter("tag", value)}
                options={tags.map((tag) => ({ value: tag, label: `#${tag}` }))}
                placeholder="All tags"
              />
              <div className="space-y-2">
                <Label htmlFor="filter-difficulty">Difficulty</Label>
                <Select
                  value={filters.difficulty ?? ALL}
                  onValueChange={(value) => setFilter("difficulty", value === ALL ? "" : (value as DifficultyValue))}
                >
                  <SelectTrigger id="filter-difficulty">
                    <SelectValue placeholder="All levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All levels</SelectItem>
                    <SelectItem value="EASY">Easy</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HARD">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-year-from">Year from</Label>
                <Input
                  id="filter-year-from"
                  inputMode="numeric"
                  placeholder="e.g. 2020"
                  value={numeric.yearFrom}
                  onChange={(event) => onNumericChange("yearFrom", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-year-to">Year to</Label>
                <Input
                  id="filter-year-to"
                  inputMode="numeric"
                  placeholder="e.g. 2026"
                  value={numeric.yearTo}
                  onChange={(event) => onNumericChange("yearTo", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-marks-min">Marks min</Label>
                <Input
                  id="filter-marks-min"
                  inputMode="numeric"
                  placeholder="e.g. 1"
                  value={numeric.marksMin}
                  onChange={(event) => onNumericChange("marksMin", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-marks-max">Marks max</Label>
                <Input
                  id="filter-marks-max"
                  inputMode="numeric"
                  placeholder="e.g. 10"
                  value={numeric.marksMax}
                  onChange={(event) => onNumericChange("marksMax", event.target.value)}
                />
              </div>
              {hasActiveFilters ? (
                <div className="flex items-end sm:col-span-2 lg:col-span-1 xl:col-span-4">
                  <Button type="button" variant="outline" onClick={clearFilters} className="w-full sm:w-auto">
                    <FilterX /> Clear all filters
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </Card>
      )}

      {questionsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : questionsQuery.isError ? (
        <EmptyState
          icon={Library}
          title="Could not load questions"
          description={errorMessage(questionsQuery.error) || "Check your connection and try again."}
          action={<Button onClick={() => questionsQuery.refetch()}>Try again</Button>}
        />
      ) : total === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={FilterX}
            title="No questions match these filters"
            description="Try a wider year or marks range, another topic, or clear the search text."
            action={
              <Button variant="outline" onClick={clearFilters}>
                <FilterX /> Clear all filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={CircleHelp}
            title="No questions yet"
            description="Add your first bilingual question. It will appear here and can be selected into generated papers."
            action={
              <Button asChild>
                <Link href="/questions/new">
                  <Plus /> Add your first question
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{from}–{to}</span> of{" "}
              <span className="font-semibold text-foreground">{total}</span> question{total === 1 ? "" : "s"}
            </p>
            {isRefreshing ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating…
              </span>
            ) : null}
          </div>

          <div className={cn("transition-opacity", isRefreshing && "opacity-60")}>
            <Card className="hidden overflow-hidden shadow-soft md:block">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id} className="bg-muted/40 hover:bg-muted/40">
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className={cell.column.id === "actions" ? "w-28 text-right" : undefined}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            <div className="space-y-3 md:hidden">
              {items.map((q) => {
                const en = getTranslation(q.translations, "en")?.questionText;
                const ta = getTranslation(q.translations, "ta")?.questionText;
                const diff = DIFFICULTY_META[q.difficulty];
                const manageable = canManage(q);
                return (
                  <Card key={q.id} className="p-4 shadow-soft">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge>{q.questionType.name}</Badge>
                      <Badge variant="outline">Q{q.questionNo}</Badge>
                      <Badge variant="outline" className={diff.badge}>
                        {diff.label}
                      </Badge>
                      <span className="ml-auto text-sm font-bold text-primary">{q.marks} mark{q.marks === 1 ? "" : "s"}</span>
                    </div>
                    <p className="mt-2.5 line-clamp-3 text-sm font-medium leading-relaxed text-foreground">{en || ta}</p>
                    {en && ta ? <p className="font-tamil mt-1 line-clamp-2 text-sm text-muted-foreground">{ta}</p> : null}
                    <p className="mt-2 text-xs text-muted-foreground">
                      {q.paper.paperName} · {q.paper.subject?.nameEn} · {q.paper.year} · {q.paper.term}
                    </p>
                    {q.topics.length > 0 || q.tags.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {q.topics.map(({ topic }) => (
                          <Badge key={topic.id} variant="muted">
                            {topic.nameEn}
                          </Badge>
                        ))}
                        {q.tags.map(({ tag }) => (
                          <span key={tag} className="text-xs text-muted-foreground">#{tag}</span>
                        ))}
                      </div>
                    ) : null}
                    <div className="mt-3.5 flex items-center gap-2 border-t pt-3">
                      <Button variant="outline" size="sm" onClick={() => setPreviewQuestion(q)} className="flex-1">
                        <Eye /> Preview
                      </Button>
                      {manageable ? (
                        <>
                          <Button asChild variant="outline" size="sm" className="flex-1">
                            <Link href={`/questions/${q.id}/edit`}>
                              <Pencil /> Edit
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDeleteTarget(q)}
                            aria-label={`Delete question ${q.questionNo}`}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950"
                          >
                            <Trash2 />
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Page {page} of {totalPages} · Added {formatDateTime(items[0]?.createdAt)}
            </p>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Button
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isRefreshing}
              >
                <ChevronLeft /> Previous
              </Button>
              <span className="px-2 text-sm font-medium text-foreground">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isRefreshing}
              >
                Next <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog open={Boolean(previewQuestion)} onOpenChange={(open) => (!open ? setPreviewQuestion(null) : null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Question preview</DialogTitle>
            <DialogDescription>
              {previewQuestion
                ? `${previewQuestion.questionType.name} · Q${previewQuestion.questionNo} · ${previewQuestion.paper.paperName}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {previewQuestion ? <QuestionPreview question={previewQuestion} showAnswers /> : null}
          <DialogFooter>
            {previewQuestion ? (
              <Button asChild variant="outline">
                <Link href={`/questions/${previewQuestion.id}`}>Open full page</Link>
              </Button>
            ) : null}
            <Button onClick={() => setPreviewQuestion(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete question {deleteTarget?.questionNo}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the question from the bank and search. Already-generated papers are not affected because
              they keep their own frozen snapshot.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              destructive
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete question"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
