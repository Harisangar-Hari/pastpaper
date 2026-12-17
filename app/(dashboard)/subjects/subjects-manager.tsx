"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BookOpen, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import type { SubjectDTO } from "@/lib/types";
import { subjectInputSchema, type SubjectInput } from "@/lib/validations";
import { apiFetch, errorMessage } from "@/lib/client";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function SubjectsManager() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SubjectDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<SubjectDTO | null>(null);

  const { data: subjects = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiFetch<SubjectDTO[]>("/api/subjects"),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubjectInput>({
    resolver: zodResolver(subjectInputSchema),
    defaultValues: { nameEn: "", nameTa: "", code: "" },
  });

  const openCreate = () => {
    setEditing(null);
    reset({ nameEn: "", nameTa: "", code: "" });
    setDialogOpen(true);
  };

  const openEdit = (subject: SubjectDTO) => {
    setEditing(subject);
    reset({ nameEn: subject.nameEn, nameTa: subject.nameTa ?? "", code: subject.code });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: SubjectInput) => {
      const payload = {
        nameEn: values.nameEn,
        nameTa: values.nameTa?.trim() ? values.nameTa.trim() : null,
        code: values.code,
      };
      return editing
        ? apiFetch<SubjectDTO>(`/api/subjects/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : apiFetch<SubjectDTO>("/api/subjects", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: (subject) => {
      toast.success(editing ? "Subject updated" : "Subject created", { description: subject.nameEn });
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error("Could not save subject", { description: errorMessage(error) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/subjects/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Subject deleted");
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete subject", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const onSubmit = (values: SubjectInput) => saveMutation.mutate(values);

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Subjects"
        description="Subjects group topics, past papers and generated papers. Only admins can add or change subjects."
        actions={
          <Button onClick={openCreate}>
            <Plus /> Add subject
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <EmptyState
          icon={BookOpen}
          title="Could not load subjects"
          description="Check your connection and try again."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects yet"
          description="Add your first subject, such as Physics, Chemistry or Combined Maths."
          action={
            <Button onClick={openCreate}>
              <Plus /> Add your first subject
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden shadow-soft md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Subject</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Topics</TableHead>
                  <TableHead>Papers</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead className="w-12 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell>
                      <p className="font-semibold text-foreground">{subject.nameEn}</p>
                      {subject.nameTa ? <p className="font-tamil text-sm text-muted-foreground">{subject.nameTa}</p> : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{subject.code}</Badge>
                    </TableCell>
                    <TableCell>{subject._count?.topics ?? 0}</TableCell>
                    <TableCell>{subject._count?.papers ?? 0}</TableCell>
                    <TableCell>{subject._count?.generatedPapers ?? 0}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${subject.nameEn}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(subject)}>
                            <Pencil /> Edit subject
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() => setDeleteTarget(subject)}
                            className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                          >
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="space-y-3 md:hidden">
            {subjects.map((subject) => (
              <Card key={subject.id} className="p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{subject.nameEn}</p>
                    {subject.nameTa ? <p className="font-tamil text-sm text-muted-foreground">{subject.nameTa}</p> : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary">{subject.code}</Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${subject.nameEn}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEdit(subject)}>
                          <Pencil /> Edit subject
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => setDeleteTarget(subject)}
                          className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="rounded-md bg-muted px-2 py-1">{subject._count?.topics ?? 0} topics</span>
                  <span className="rounded-md bg-muted px-2 py-1">{subject._count?.papers ?? 0} papers</span>
                  <span className="rounded-md bg-muted px-2 py-1">{subject._count?.generatedPapers ?? 0} generated</span>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => (saveMutation.isPending ? null : setDialogOpen(open))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit subject" : "Add subject"}</DialogTitle>
            <DialogDescription>
              {editing ? "Update the subject names or code." : "Create a subject to group topics, papers and questions."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="subject-name-en">English name</Label>
              <Input id="subject-name-en" placeholder="e.g. Physics" aria-invalid={Boolean(errors.nameEn)} {...register("nameEn")} />
              {errors.nameEn ? <p className="text-xs font-medium text-destructive">{errors.nameEn.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject-name-ta">Tamil name (optional)</Label>
              <Input
                id="subject-name-ta"
                className="font-tamil"
                placeholder="எ.கா. இயற்பியல்"
                aria-invalid={Boolean(errors.nameTa)}
                {...register("nameTa")}
              />
              {errors.nameTa ? <p className="text-xs font-medium text-destructive">{errors.nameTa.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject-code">Code</Label>
              <Input
                id="subject-code"
                placeholder="e.g. PHY"
                className="uppercase"
                aria-invalid={Boolean(errors.code)}
                aria-describedby="subject-code-hint"
                {...register("code")}
              />
              <p id="subject-code-hint" className="text-xs text-muted-foreground">
                Short unique code. Letters, numbers, hyphen or underscore.
              </p>
              {errors.code ? <p className="text-xs font-medium text-destructive">{errors.code.message}</p> : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editing ? "Save changes" : "Create subject"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.nameEn}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone. A subject can only be deleted when it has no topics, papers or generated papers.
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
              {deleteMutation.isPending ? "Deleting…" : "Delete subject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
