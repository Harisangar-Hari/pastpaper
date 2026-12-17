"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BookOpen, CornerDownRight, ListTree, Pencil, Plus, Trash2 } from "lucide-react";
import type { SubjectDTO, TopicDTO } from "@/lib/types";
import { topicInputSchema, type TopicInput } from "@/lib/validations";
import { apiFetch, errorMessage } from "@/lib/client";
import { buildTopicTree, collectDescendantTopicIds, flattenTopicTree } from "@/lib/question-utils";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

interface NodeActions {
  onAddChild: (topic: TopicDTO) => void;
  onEdit: (topic: TopicDTO) => void;
  onDelete: (topic: TopicDTO) => void;
}

function TopicNode({ node, depth, actions }: { node: TopicDTO; depth: number; actions: NodeActions }) {
  return (
    <li>
      <div
        className={cn(
          "group flex flex-col gap-2 rounded-lg border bg-card p-3 shadow-sm transition-colors hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between",
          depth > 0 && "bg-card/70"
        )}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          {depth > 0 ? <CornerDownRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" /> : null}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{node.nameEn}</p>
            {node.nameTa ? <p className="font-tamil text-sm text-muted-foreground">{node.nameTa}</p> : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <Badge variant="muted" className="mr-1">
            {node._count?.questions ?? 0} question{(node._count?.questions ?? 0) === 1 ? "" : "s"}
          </Badge>
          <Button variant="ghost" size="sm" onClick={() => actions.onAddChild(node)}>
            <Plus /> Subtopic
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => actions.onEdit(node)} aria-label={`Edit ${node.nameEn}`}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => actions.onDelete(node)}
            aria-label={`Delete ${node.nameEn}`}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      {node.children && node.children.length > 0 ? (
        <ul className="ml-4 mt-2 space-y-2 border-l-2 border-dashed border-border pl-3 sm:ml-6">
          {node.children.map((child) => (
            <TopicNode key={child.id} node={child} depth={depth + 1} actions={actions} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function TopicsManager() {
  const queryClient = useQueryClient();
  const [selectedSubjectId, setSelectedSubjectId] = React.useState<string>("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TopicDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<TopicDTO | null>(null);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiFetch<SubjectDTO[]>("/api/subjects"),
  });
  const topicsQuery = useQuery({
    queryKey: ["topics"],
    queryFn: () => apiFetch<TopicDTO[]>("/api/topics"),
  });

  const subjects = subjectsQuery.data ?? [];
  const topics = topicsQuery.data ?? [];

  React.useEffect(() => {
    if (subjects.length === 0) return;
    if (!selectedSubjectId || !subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TopicInput>({
    resolver: zodResolver(topicInputSchema),
    defaultValues: { subjectId: "", nameEn: "", nameTa: "", parentTopicId: "" },
  });

  const formSubjectId = watch("subjectId");
  const formParentId = watch("parentTopicId") ?? "";

  const formSubjectTopics = React.useMemo(
    () => topics.filter((t) => t.subjectId === formSubjectId),
    [topics, formSubjectId]
  );

  const excludedIds = React.useMemo(() => {
    if (!editing) return new Set<string>();
    return new Set(collectDescendantTopicIds(formSubjectTopics, editing.id));
  }, [editing, formSubjectTopics]);

  const parentOptions = React.useMemo(
    () => flattenTopicTree(buildTopicTree(formSubjectTopics.filter((t) => !excludedIds.has(t.id)))),
    [formSubjectTopics, excludedIds]
  );

  React.useEffect(() => {
    if (!dialogOpen || !formParentId) return;
    const stillValid = parentOptions.some((option) => option.id === formParentId);
    if (!stillValid) setValue("parentTopicId", "");
  }, [dialogOpen, formParentId, parentOptions, setValue]);

  const openCreate = (parent?: TopicDTO) => {
    const subjectId = parent?.subjectId ?? selectedSubjectId ?? subjects[0]?.id ?? "";
    setEditing(null);
    reset({ subjectId, nameEn: "", nameTa: "", parentTopicId: parent?.id ?? "" });
    setDialogOpen(true);
  };

  const openEdit = (topic: TopicDTO) => {
    setEditing(topic);
    reset({
      subjectId: topic.subjectId,
      nameEn: topic.nameEn,
      nameTa: topic.nameTa ?? "",
      parentTopicId: topic.parentTopicId ?? "",
    });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: TopicInput) => {
      const payload = {
        subjectId: values.subjectId,
        nameEn: values.nameEn,
        nameTa: values.nameTa?.trim() ? values.nameTa.trim() : null,
        parentTopicId: values.parentTopicId || null,
      };
      return editing
        ? apiFetch<TopicDTO>(`/api/topics/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : apiFetch<TopicDTO>("/api/topics", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: (topic) => {
      toast.success(editing ? "Topic updated" : "Topic created", { description: topic.nameEn });
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      setSelectedSubjectId(topic.subjectId);
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error("Could not save topic", { description: errorMessage(error) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ ok: boolean }>(`/api/topics/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Topic deleted");
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error("Could not delete topic", { description: errorMessage(error) });
      setDeleteTarget(null);
    },
  });

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const tree = React.useMemo(
    () => buildTopicTree(topics.filter((t) => t.subjectId === selectedSubjectId)),
    [topics, selectedSubjectId]
  );

  const loading = subjectsQuery.isLoading || topicsQuery.isLoading;

  const actions: NodeActions = {
    onAddChild: (topic) => openCreate(topic),
    onEdit: openEdit,
    onDelete: setDeleteTarget,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Topics"
        description="Build a topic tree for each subject. Questions can be tagged with any topic, and filters include subtopics automatically."
        actions={
          <Button onClick={() => openCreate()} disabled={subjects.length === 0}>
            <Plus /> Add topic
          </Button>
        }
      />

      {loading ? (
        <Card className="mb-5 p-4 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full space-y-2 sm:max-w-xs">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
        </Card>
      ) : subjectsQuery.isError || topicsQuery.isError ? (
        <EmptyState
          icon={ListTree}
          title="Could not load topics"
          description="Check your connection and try again."
          action={
            <Button
              onClick={() => {
                void subjectsQuery.refetch();
                void topicsQuery.refetch();
              }}
            >
              Try again
            </Button>
          }
        />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Add a subject first"
          description="Topics always belong to a subject. Create at least one subject, then come back to build its topic tree."
          action={
            <Button asChild>
              <Link href="/subjects">
                <Plus /> Go to Subjects
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <Card className="mb-5 p-4 shadow-soft sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full space-y-2 sm:max-w-xs">
                <Label htmlFor="topic-subject-filter">Subject</Label>
                <Select value={selectedSubjectId} onValueChange={setSelectedSubjectId}>
                  <SelectTrigger id="topic-subject-filter">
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
              </div>
              <p className="text-sm text-muted-foreground">
                {selectedSubject?.nameEn}: {topics.filter((t) => t.subjectId === selectedSubjectId).length} topic(s)
              </p>
            </div>
          </Card>

          {tree.length === 0 ? (
            <EmptyState
              icon={ListTree}
              title={`No topics for ${selectedSubject?.nameEn ?? "this subject"} yet`}
              description="Start with broad topics and add subtopics underneath them."
              action={
                <Button onClick={() => openCreate()}>
                  <Plus /> Add first topic
                </Button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {tree.map((node) => (
                <TopicNode key={node.id} node={node} depth={0} actions={actions} />
              ))}
            </ul>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => (saveMutation.isPending ? null : setDialogOpen(open))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit topic" : "Add topic"}</DialogTitle>
            <DialogDescription>
              {editing ? "Rename the topic or move it under another topic." : "Give the topic English and Tamil names."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="topic-subject">Subject</Label>
              <Controller
                control={control}
                name="subjectId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(editing)}>
                    <SelectTrigger id="topic-subject" aria-invalid={Boolean(errors.subjectId)}>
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

            <div className="space-y-2">
              <Label htmlFor="topic-parent">Parent topic (optional)</Label>
              <Controller
                control={control}
                name="parentTopicId"
                render={({ field }) => (
                  <Select value={field.value || "__none__"} onValueChange={(value) => field.onChange(value === "__none__" ? "" : value)}>
                    <SelectTrigger id="topic-parent">
                      <SelectValue placeholder="Top-level topic" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">None — top-level topic</SelectItem>
                      {parentOptions.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {"— ".repeat(option.depth)}
                          {option.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-muted-foreground">Leave as “None” to create a top-level topic.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="topic-name-en">English name</Label>
              <Input id="topic-name-en" placeholder="e.g. Kinematics" aria-invalid={Boolean(errors.nameEn)} {...register("nameEn")} />
              {errors.nameEn ? <p className="text-xs font-medium text-destructive">{errors.nameEn.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="topic-name-ta">Tamil name (optional)</Label>
              <Input
                id="topic-name-ta"
                className="font-tamil"
                placeholder="எ.கா. இயக்கவியல்"
                aria-invalid={Boolean(errors.nameTa)}
                {...register("nameTa")}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editing ? "Save changes" : "Create topic"}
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
              Subtopics will move to the top level. Questions keep their other topics, but lose this one. This cannot be
              undone.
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
              {deleteMutation.isPending ? "Deleting…" : "Delete topic"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
