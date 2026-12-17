"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Clock,
  FilePlus2,
  Files,
  Languages,
  Layers,
  ListChecks,
  MoreVertical,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import type { GeneratedPaperListItemDTO, LanguageValue } from "@/lib/types";
import { apiFetch, errorMessage } from "@/lib/client";
import { LANGUAGE_LABELS, formatDateTime } from "@/lib/question-utils";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { CardListSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function GeneratedPapersManager({ userId, role }: { userId: string; role: "ADMIN" | "TEACHER" }) {
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = React.useState<GeneratedPaperListItemDTO | null>(null);

  const { data: papers = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["generated-papers"],
    queryFn: () => apiFetch<GeneratedPaperListItemDTO[]>("/api/generated-papers"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/generated-papers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Generated paper deleted");
      queryClient.invalidateQueries({ queryKey: ["generated-papers"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete generated paper", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const canManage = (paper: GeneratedPaperListItemDTO) => role === "ADMIN" || paper.createdBy === userId;

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Generated Papers"
        description="Assembled papers with frozen snapshots. Open one to preview and export the question paper, answer key or an editable Word file."
        actions={
          <Button asChild>
            <Link href="/generated-papers/new">
              <Plus /> Generate paper
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <CardListSkeleton count={4} />
      ) : isError ? (
        <EmptyState
          icon={Files}
          title="Could not load generated papers"
          description={errorMessage(error) || "Check your connection and try again."}
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : papers.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title="No generated papers yet"
          description="Pick questions from the bank, arrange them into sections and freeze your first paper."
          action={
            <Button asChild>
              <Link href="/generated-papers/new">
                <Plus /> Generate your first paper
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {papers.length} generated paper{papers.length === 1 ? "" : "s"}
            {role === "ADMIN" ? " across all users" : " created by you"}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {papers.map((paper) => (
              <Card key={paper.id} className="flex flex-col p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge>{paper.subject?.nameEn ?? "Subject"}</Badge>
                    <Badge variant="muted">{LANGUAGE_LABELS[paper.language as LanguageValue] ?? paper.language}</Badge>
                  </div>
                  {canManage(paper) ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${paper.title}`}>
                          <MoreVertical />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => setDeleteTarget(paper)}
                          className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                        >
                          <Trash2 /> Delete paper
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </div>

                <Link href={`/generated-papers/${paper.id}`} className="group mt-3 block rounded-md">
                  <h2 className="text-balance text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                    {paper.title}
                  </h2>
                </Link>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5" /> {paper._count?.questions ?? 0} questions
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" /> {paper._count?.sections ?? 0} sections
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> {paper.durationMinutes ? `${paper.durationMinutes} min` : "No time limit"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Languages className="h-3.5 w-3.5" /> {paper.numberingMode === "preserve" ? "Original numbers" : "Auto numbers"}
                  </span>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3 border-t pt-4">
                  <div>
                    <p className="text-2xl font-bold leading-none tracking-tight text-primary">{paper.totalMarks}</p>
                    <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Total marks</p>
                  </div>
                  <div className="text-right text-[11px] leading-relaxed text-muted-foreground">
                    <p className="inline-flex items-center gap-1">
                      <UserRound className="h-3 w-3" /> {paper.creator?.name ?? "—"}
                    </p>
                    <p>{formatDateTime(paper.createdAt)}</p>
                  </div>
                </div>

                <Button asChild className="mt-4 w-full" variant="outline">
                  <Link href={`/generated-papers/${paper.id}`}>Open & export</Link>
                </Button>
              </Card>
            ))}
          </div>
        </>
      )}

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the generated paper and its frozen snapshot. The source questions in the question bank are
              not deleted. This cannot be undone.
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
              {deleteMutation.isPending ? "Deleting…" : "Delete generated paper"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
