"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarDays, FolderOpen, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import type { PaperDTO, SubjectDTO } from "@/lib/types";
import { paperInputSchema, type PaperInput } from "@/lib/validations";
import { apiFetch, errorMessage } from "@/lib/client";
import { MODEL_TYPE_OPTIONS, TERM_OPTIONS, formatDateTime } from "@/lib/question-utils";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { FilterPanelSkeleton, TableSkeleton } from "@/components/skeletons";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NONE = "__none__";
const LANGUAGE_OPTIONS = ["English + Tamil", "English", "Tamil", "Sinhala"];

export function PapersManager({ userId, role }: { userId: string; role: "ADMIN" | "TEACHER" }) {
  const queryClient = useQueryClient();
  const [subjectFilter, setSubjectFilter] = React.useState("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PaperDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<PaperDTO | null>(null);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiFetch<SubjectDTO[]>("/api/subjects"),
  });
  const papersQuery = useQuery({
    queryKey: ["papers"],
    queryFn: () => apiFetch<PaperDTO[]>("/api/papers"),
  });

  const subjects = subjectsQuery.data ?? [];
  const papers = papersQuery.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<PaperInput>({
    resolver: zodResolver(paperInputSchema) as Resolver<PaperInput>,
    defaultValues: {
      subjectId: "",
      year: new Date().getFullYear(),
      term: "Term 1",
      paperName: "",
      modelType: "Past",
      language: "English + Tamil",
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      subjectId: subjects[0]?.id ?? "",
      year: new Date().getFullYear(),
      term: "Term 1",
      paperName: "",
      modelType: "Past",
      language: "English + Tamil",
    });
    setDialogOpen(true);
  };

  const openEdit = (paper: PaperDTO) => {
    setEditing(paper);
    reset({
      subjectId: paper.subjectId,
      year: paper.year,
      term: paper.term,
      paperName: paper.paperName,
      modelType: paper.modelType ?? NONE,
      language: paper.language ?? NONE,
    });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: PaperInput) => {
      const payload = {
        subjectId: values.subjectId,
        year: values.year,
        term: values.term,
        paperName: values.paperName,
        modelType: values.modelType === NONE ? null : values.modelType || null,
        language: values.language === NONE ? null : values.language || null,
      };
      return editing
        ? apiFetch<PaperDTO>(`/api/papers/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : apiFetch<PaperDTO>("/api/papers", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: (paper) => {
      toast.success(editing ? "Paper updated" : "Paper created", {
        description: `${paper.paperName} · ${paper.subject?.nameEn ?? ""}`,
      });
      queryClient.invalidateQueries({ queryKey: ["papers"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error("Could not save paper", { description: errorMessage(error) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/papers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Paper deleted");
      queryClient.invalidateQueries({ queryKey: ["papers"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete paper", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const filtered = subjectFilter === "all" ? papers : papers.filter((p) => p.subjectId === subjectFilter);
  const loading = papersQuery.isLoading || subjectsQuery.isLoading;
  const termOptions = React.useMemo(() => {
    const set = new Set(TERM_OPTIONS);
    if (editing?.term) set.add(editing.term);
    return [...set];
  }, [editing]);
  const modelTypeOptions = React.useMemo(() => {
    const set = new Set(MODEL_TYPE_OPTIONS);
    if (editing?.modelType) set.add(editing.modelType);
    return [...set];
  }, [editing]);
  const languageOptions = React.useMemo(() => {
    const set = new Set(LANGUAGE_OPTIONS);
    if (editing?.language) set.add(editing.language);
    return [...set];
  }, [editing]);

  const canManage = (paper: PaperDTO) => role === "ADMIN" || paper.createdBy === userId;

  const actionsMenu = (paper: PaperDTO) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${paper.paperName}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => openEdit(paper)}>
          <Pencil /> Edit paper
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => setDeleteTarget(paper)}
          className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
        >
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Past Papers"
        description="A paper is the context for questions: subject, year, term or model type, and paper name. Every question belongs to one paper."
        actions={
          <Button onClick={openCreate} disabled={subjects.length === 0}>
            <Plus /> Add paper
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-5">
          <FilterPanelSkeleton />
          <TableSkeleton rows={5} />
        </div>
      ) : papersQuery.isError || subjectsQuery.isError ? (
        <EmptyState
          icon={FolderOpen}
          title="Could not load papers"
          description="Check your connection and try again."
          action={
            <Button
              onClick={() => {
                void papersQuery.refetch();
                void subjectsQuery.refetch();
              }}
            >
              Try again
            </Button>
          }
        />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No subjects available yet"
          description="Papers belong to subjects. Ask an admin to create subjects and topics first."
          action={
            role === "ADMIN" ? (
              <Button asChild>
                <Link href="/subjects">
                  <Plus /> Go to Subjects
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <Card className="mb-5 p-4 shadow-soft sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full space-y-2 sm:max-w-xs">
                <Label htmlFor="paper-subject-filter">Filter by subject</Label>
                <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                  <SelectTrigger id="paper-subject-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All subjects</SelectItem>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>
                        {subject.nameEn} ({subject.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                Showing {filtered.length} of {papers.length} paper(s)
              </p>
            </div>
          </Card>

          {papers.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No past papers yet"
              description="Add a paper context such as “2024 Term 3 Test — Physics”. You can also create one while adding a question."
              action={
                <Button onClick={openCreate}>
                  <Plus /> Add your first paper
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No papers for this subject"
              description="Try another subject filter, or add a new paper for this subject."
              action={
                <Button variant="outline" onClick={() => setSubjectFilter("all")}>
                  Clear filter
                </Button>
              }
            />
          ) : (
            <>
              <Card className="hidden overflow-hidden shadow-soft md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>Paper</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Year / Term</TableHead>
                      <TableHead>Questions</TableHead>
                      <TableHead>Created by</TableHead>
                      <TableHead className="w-12 text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((paper) => (
                      <TableRow key={paper.id}>
                        <TableCell>
                          <p className="font-semibold text-foreground">{paper.paperName}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {paper.modelType ? <Badge variant="outline">{paper.modelType}</Badge> : null}
                            {paper.language ? <Badge variant="muted">{paper.language}</Badge> : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{paper.subject?.nameEn}</p>
                          {paper.subject?.nameTa ? (
                            <p className="font-tamil text-xs text-muted-foreground">{paper.subject.nameTa}</p>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{paper.year}</p>
                          <p className="text-xs text-muted-foreground">{paper.term}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {paper._count?.questions ?? 0} question{(paper._count?.questions ?? 0) === 1 ? "" : "s"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm text-foreground">{paper.creator?.name ?? "—"}</p>
                          <p className="text-xs text-muted-foreground">{formatDateTime(paper.createdAt)}</p>
                        </TableCell>
                        <TableCell className="text-right">
                          {canManage(paper) ? actionsMenu(paper) : <span className="text-xs text-muted-foreground">View only</span>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <div className="space-y-3 md:hidden">
                {filtered.map((paper) => (
                  <Card key={paper.id} className="p-4 shadow-soft">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug text-foreground">{paper.paperName}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {paper.subject?.nameEn} · {paper.year} · {paper.term}
                        </p>
                      </div>
                      {canManage(paper) ? actionsMenu(paper) : null}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {paper.modelType ? <Badge variant="outline">{paper.modelType}</Badge> : null}
                      <Badge variant="secondary">
                        {paper._count?.questions ?? 0} question{(paper._count?.questions ?? 0) === 1 ? "" : "s"}
                      </Badge>
                      {paper.language ? <Badge variant="muted">{paper.language}</Badge> : null}
                    </div>
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" /> {paper.creator?.name ?? "—"} · {formatDateTime(paper.createdAt)}
                    </p>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => (saveMutation.isPending ? null : setDialogOpen(open))}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit paper" : "Add paper"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update how this paper is labelled. Changing the subject is blocked while questions use it."
                : "Describe the paper context. Questions added to it will inherit these labels for filtering."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="paper-name">Paper name</Label>
              <Input
                id="paper-name"
                placeholder="e.g. 2024 Term 3 Test — Physics"
                aria-invalid={Boolean(errors.paperName)}
                {...register("paperName")}
              />
              {errors.paperName ? <p className="text-xs font-medium text-destructive">{errors.paperName.message}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="paper-subject">Subject</Label>
              <Controller
                control={control}
                name="subjectId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="paper-subject" aria-invalid={Boolean(errors.subjectId)}>
                      <SelectValue placeholder="Choose a subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>
                          {subject.nameEn} ({subject.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.subjectId ? <p className="text-xs font-medium text-destructive">{errors.subjectId.message}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="paper-year">Year</Label>
                <Input
                  id="paper-year"
                  type="number"
                  inputMode="numeric"
                  min={1990}
                  max={2100}
                  aria-invalid={Boolean(errors.year)}
                  {...register("year", { valueAsNumber: true })}
                />
                {errors.year ? <p className="text-xs font-medium text-destructive">{errors.year.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="paper-term">Term / category</Label>
                <Controller
                  control={control}
                  name="term"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="paper-term" aria-invalid={Boolean(errors.term)}>
                        <SelectValue placeholder="Choose term" />
                      </SelectTrigger>
                      <SelectContent>
                        {termOptions.map((term) => (
                          <SelectItem key={term} value={term}>
                            {term}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.term ? <p className="text-xs font-medium text-destructive">{errors.term.message}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="paper-model-type">Model type (optional)</Label>
                <Controller
                  control={control}
                  name="modelType"
                  render={({ field }) => (
                    <Select value={field.value || NONE} onValueChange={field.onChange}>
                      <SelectTrigger id="paper-model-type">
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>None</SelectItem>
                        {modelTypeOptions.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paper-language">Language (informational)</Label>
                <Controller
                  control={control}
                  name="language"
                  render={({ field }) => (
                    <Select value={field.value || NONE} onValueChange={field.onChange}>
                      <SelectTrigger id="paper-language">
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Not specified</SelectItem>
                        {languageOptions.map((lang) => (
                          <SelectItem key={lang} value={lang}>
                            {lang}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editing ? "Save changes" : "Create paper"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.paperName}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone. A paper can only be deleted when no questions are linked to it, including
              soft-deleted questions.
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
              {deleteMutation.isPending ? "Deleting…" : "Delete paper"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
