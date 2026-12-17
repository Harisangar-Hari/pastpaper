"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CircleCheckBig, Info, ListChecks, MoreHorizontal, Pencil, PenLine, Plus, Shapes, Trash2 } from "lucide-react";
import type { QuestionTypeDTO } from "@/lib/types";
import { questionTypeInputSchema, type QuestionTypeInput } from "@/lib/validations";
import { apiFetch, errorMessage } from "@/lib/client";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export function QuestionTypesManager() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<QuestionTypeDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<QuestionTypeDTO | null>(null);

  const { data: types = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["question-types"],
    queryFn: () => apiFetch<QuestionTypeDTO[]>("/api/question-types"),
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<QuestionTypeInput>({
    resolver: zodResolver(questionTypeInputSchema) as Resolver<QuestionTypeInput>,
    defaultValues: { name: "", isMcq: false },
  });

  const openCreate = () => {
    setEditing(null);
    reset({ name: "", isMcq: false });
    setDialogOpen(true);
  };

  const openEdit = (type: QuestionTypeDTO) => {
    setEditing(type);
    reset({ name: type.name, isMcq: type.isMcq });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: QuestionTypeInput) =>
      editing
        ? apiFetch<QuestionTypeDTO>(`/api/question-types/${editing.id}`, {
            method: "PATCH",
            body: JSON.stringify(values),
          })
        : apiFetch<QuestionTypeDTO>("/api/question-types", { method: "POST", body: JSON.stringify(values) }),
    onSuccess: (type) => {
      toast.success(editing ? "Question type updated" : "Question type created", { description: type.name });
      queryClient.invalidateQueries({ queryKey: ["question-types"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error("Could not save question type", { description: errorMessage(error) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/question-types/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Question type deleted");
      queryClient.invalidateQueries({ queryKey: ["question-types"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete question type", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const usedCount = editing?._count?.questions ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Question Types"
        description="Question types are dynamic: add new ones whenever your paper structure needs them. Each type is either multiple-choice or written."
        actions={
          <Button onClick={openCreate}>
            <Plus /> Add question type
          </Button>
        }
      />

      <div className="mb-5 flex gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          Only admins can create, edit or delete question types. Teachers choose from this list when they add questions.
          An MCQ type shows options and a correct answer; a written type shows sub-parts with model answers.
        </p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={3} />
      ) : isError ? (
        <EmptyState
          icon={Shapes}
          title="Could not load question types"
          description="Check your connection and try again."
          action={<Button onClick={() => refetch()}>Try again</Button>}
        />
      ) : types.length === 0 ? (
        <EmptyState
          icon={Shapes}
          title="No question types yet"
          description="Create types like MCQ, Structured, Essay or Short Answer."
          action={
            <Button onClick={openCreate}>
              <Plus /> Add your first question type
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden shadow-soft md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Type</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Questions using it</TableHead>
                  <TableHead className="w-12 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {types.map((type) => (
                  <TableRow key={type.id}>
                    <TableCell className="font-semibold text-foreground">{type.name}</TableCell>
                    <TableCell>
                      {type.isMcq ? (
                        <Badge variant="info">
                          <CircleCheckBig className="h-3.5 w-3.5" /> MCQ — options
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <PenLine className="h-3.5 w-3.5" /> Written — sub-parts
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{type._count?.questions ?? 0}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${type.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(type)}>
                            <Pencil /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() => setDeleteTarget(type)}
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
            {types.map((type) => (
              <Card key={type.id} className="p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">{type.name}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {type.isMcq ? (
                        <Badge variant="info">MCQ — options</Badge>
                      ) : (
                        <Badge variant="secondary">Written — sub-parts</Badge>
                      )}
                      <span className="text-xs text-muted-foreground">{type._count?.questions ?? 0} questions</span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${type.name}`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => openEdit(type)}>
                        <Pencil /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onSelect={() => setDeleteTarget(type)}
                        className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                      >
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => (saveMutation.isPending ? null : setDialogOpen(open))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit question type" : "Add question type"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Rename the type. Its format can change only while no questions use it."
                : "Name the type and choose whether it uses options or written sub-parts."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="type-name">Name</Label>
              <Input
                id="type-name"
                placeholder="e.g. Short Answer, Case Study, Assertion–Reason"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name ? <p className="text-xs font-medium text-destructive">{errors.name.message}</p> : null}
            </div>

            <div className="space-y-2">
              <Label>Format</Label>
              <Controller
                control={control}
                name="isMcq"
                render={({ field }) => (
                  <div className="space-y-2.5">
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                        field.value ? "border-primary bg-accent/60" : "hover:bg-muted/50"
                      } ${usedCount > 0 ? "cursor-not-allowed opacity-70" : ""}`}
                    >
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                        disabled={usedCount > 0}
                        aria-describedby="is-mcq-hint"
                      />
                      <span>
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <ListChecks className="h-4 w-4 text-primary" /> Multiple-choice question (MCQ)
                        </span>
                        <span id="is-mcq-hint" className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          Questions of this type get 2 or more options, one correct answer and optional explanations.
                        </span>
                      </span>
                    </label>
                    {usedCount > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {usedCount} question(s) already use this type, so the format is locked. The name can still be changed.
                      </p>
                    ) : null}
                  </div>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editing ? "Save changes" : "Create question type"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              A question type can only be deleted when no questions use it. Existing questions in the bank stay safe.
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
              {deleteMutation.isPending ? "Deleting…" : "Delete question type"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
