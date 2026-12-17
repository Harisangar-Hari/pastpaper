"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useFieldArray, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  FileQuestion,
  FolderOpen,
  ImagePlus,
  Info,
  ListChecks,
  ListTree,
  Loader2,
  PenLine,
  Plus,
  Save,
  Tags,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { PaperDTO, QuestionDTO, QuestionTypeDTO, SubjectDTO, TopicDTO } from "@/lib/types";
import {
  questionFormSchema,
  type QuestionFormInput,
  type QuestionInput,
} from "@/lib/validations";
import { apiFetch, errorMessage } from "@/lib/client";
import {
  buildTopicTree,
  flattenTopicTree,
  getTranslation,
  optionLabelFromIndex,
  partLabelFromIndex,
  sumPartMarks,
} from "@/lib/question-utils";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface QuestionFormSubject extends SubjectDTO {
  topics: TopicDTO[];
  papers: PaperDTO[];
}

const NEW_PAPER = "__new__";
const NONE = "__none__";
const LANGUAGE_OPTIONS = ["English + Tamil", "English", "Tamil", "Sinhala"];
const TERMS = ["Term 1", "Term 2", "Term 3", "Model", "Past", "Provincial", "Uncategorized"];
const MODEL_TYPES = ["Past", "Model", "Provincial", "School", "Other"];

function blankOptions() {
  return Array.from({ length: 4 }, (_, index) => ({
    label: optionLabelFromIndex(index),
    isCorrect: false,
    textEn: "",
    textTa: "",
  }));
}

function blankPart(index: number) {
  return {
    partLabel: partLabelFromIndex(index),
    marks: 1,
    textEn: "",
    textTa: "",
    answerEn: "",
    answerTa: "",
  };
}

function firstIssue(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.message === "string" && record.message) return record.message;
  for (const key of Object.keys(record)) {
    const found = firstIssue(record[key]);
    if (found) return found;
  }
  return undefined;
}

export function QuestionForm({
  mode,
  subjects,
  questionTypes,
  initialQuestion,
}: {
  mode: "create" | "edit";
  subjects: QuestionFormSubject[];
  questionTypes: QuestionTypeDTO[];
  initialQuestion?: QuestionDTO;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const currentYear = new Date().getFullYear();

  const initialSubjectId = initialQuestion?.paper.subjectId ?? subjects[0]?.id ?? "";
  const initialPapers = subjects.find((s) => s.id === initialSubjectId)?.papers ?? [];

  const [paperSubjectId, setPaperSubjectId] = React.useState(initialSubjectId);
  const [paperChoice, setPaperChoice] = React.useState(initialQuestion?.paperId ?? initialPapers[0]?.id ?? NEW_PAPER);
  const [paperError, setPaperError] = React.useState("");
  const [newPaper, setNewPaper] = React.useState({
    year: String(currentYear),
    term: "Term 1",
    paperName: "",
    modelType: "Past",
    language: "English + Tamil",
  });
  const [tagInput, setTagInput] = React.useState("");
  const [uploading, setUploading] = React.useState(false);

  const defaultType = initialQuestion?.questionTypeId ?? questionTypes.find((t) => t.isMcq)?.id ?? questionTypes[0]?.id ?? "";

  const defaultValues: QuestionFormInput = React.useMemo(() => {
    if (initialQuestion) {
      const en = getTranslation(initialQuestion.translations, "en");
      const ta = getTranslation(initialQuestion.translations, "ta");
      return {
        questionNo: initialQuestion.questionNo,
        questionTypeId: initialQuestion.questionTypeId,
        difficulty: initialQuestion.difficulty,
        marks: initialQuestion.marks,
        textEn: en?.questionText ?? "",
        textTa: ta?.questionText ?? "",
        explanationEn: en?.explanation ?? "",
        explanationTa: ta?.explanation ?? "",
        options: initialQuestion.mcqOptions.map((option) => ({
          label: option.label,
          isCorrect: option.isCorrect,
          textEn: getTranslation(option.translations, "en")?.optionText ?? "",
          textTa: getTranslation(option.translations, "ta")?.optionText ?? "",
        })),
        parts: initialQuestion.structuredParts.map((part) => ({
          partLabel: part.partLabel,
          marks: part.marks,
          textEn: getTranslation(part.translations, "en")?.partText ?? "",
          textTa: getTranslation(part.translations, "ta")?.partText ?? "",
          answerEn: getTranslation(part.answers, "en")?.answerText ?? "",
          answerTa: getTranslation(part.answers, "ta")?.answerText ?? "",
        })),
        topicIds: initialQuestion.topics.map((t) => t.topicId),
        tags: initialQuestion.tags.map((t) => t.tag),
        images: initialQuestion.images.map((image) => ({
          url: image.imageUrl,
          caption: image.caption ?? "",
          language: image.language === "en" || image.language === "ta" ? image.language : null,
          order: image.order,
        })),
      };
    }
    const firstType = questionTypes.find((t) => t.id === defaultType);
    return {
      questionNo: "1",
      questionTypeId: defaultType,
      difficulty: "MEDIUM",
      marks: firstType?.isMcq ? 1 : undefined,
      textEn: "",
      textTa: "",
      explanationEn: "",
      explanationTa: "",
      options: firstType?.isMcq ? blankOptions() : [],
      parts: firstType && !firstType.isMcq ? [blankPart(0)] : [],
      topicIds: [],
      tags: [],
      images: [],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion, questionTypes]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<QuestionFormInput>({
    resolver: zodResolver(questionFormSchema) as Resolver<QuestionFormInput>,
    defaultValues,
  });

  const optionsArray = useFieldArray({ control, name: "options" });
  const partsArray = useFieldArray({ control, name: "parts" });
  const imagesArray = useFieldArray({ control, name: "images" });

  const watchedTypeId = watch("questionTypeId");
  const selectedType = questionTypes.find((t) => t.id === watchedTypeId);
  const isMcq = Boolean(selectedType?.isMcq);
  const watchedParts = watch("parts") ?? [];
  const watchedOptions = watch("options") ?? [];
  const watchedTags = watch("tags") ?? [];
  const watchedTopicIds = watch("topicIds") ?? [];
  const watchedImages = watch("images") ?? [];
  const totalMarks = sumPartMarks(watchedParts);
  const correctIndex = watchedOptions.findIndex((option) => option.isCorrect);

  const currentSubject = subjects.find((s) => s.id === paperSubjectId);
  const currentPapers = currentSubject?.papers ?? [];
  const subjectTopics = currentSubject?.topics ?? [];
  const flatTopics = React.useMemo(() => flattenTopicTree(buildTopicTree(subjectTopics)), [subjectTopics]);

  const handleTypeChange = (typeId: string) => {
    setValue("questionTypeId", typeId, { shouldDirty: true, shouldValidate: true });
    const nextType = questionTypes.find((t) => t.id === typeId);
    if (nextType?.isMcq) {
      if ((getValues("options") ?? []).length < 2) setValue("options", blankOptions());
      setValue("parts", []);
      if (!getValues("marks")) setValue("marks", 1);
    } else {
      setValue("options", []);
      if ((getValues("parts") ?? []).length < 1) setValue("parts", [blankPart(0)]);
      setValue("marks", undefined);
    }
  };

  const handleSubjectChange = (subjectId: string) => {
    const nextSubject = subjects.find((s) => s.id === subjectId);
    const papers = nextSubject?.papers ?? [];
    setPaperSubjectId(subjectId);
    setPaperChoice(papers[0]?.id ?? NEW_PAPER);
    setValue("topicIds", []);
    setNewPaper({
      year: String(currentYear),
      term: "Term 1",
      paperName: "",
      modelType: "Past",
      language: "English + Tamil",
    });
    setPaperError("");
  };

  const markCorrect = (index: number) => {
    optionsArray.fields.forEach((_, i) => {
      setValue(`options.${i}.isCorrect`, i === index, { shouldDirty: true });
    });
  };

  const addOption = () => {
    if (optionsArray.fields.length >= 12) {
      toast.error("Too many options", { description: "An MCQ can have up to 12 options." });
      return;
    }
    optionsArray.append({
      label: optionLabelFromIndex(optionsArray.fields.length),
      isCorrect: false,
      textEn: "",
      textTa: "",
    });
  };

  const removeOption = (index: number) => {
    if (optionsArray.fields.length <= 2) {
      toast.error("At least 2 options are needed for an MCQ");
      return;
    }
    const next = (getValues("options") ?? [])
      .filter((_, i) => i !== index)
      .map((option, i) => ({ ...option, label: optionLabelFromIndex(i) }));
    optionsArray.replace(next);
  };

  const rewriteParts = (updater: (parts: QuestionFormInput["parts"]) => QuestionFormInput["parts"]) => {
    const next = updater(getValues("parts") ?? []).map((part, index) => ({
      ...part,
      partLabel: partLabelFromIndex(index),
    }));
    partsArray.replace(next);
  };

  const addPart = () => {
    if (partsArray.fields.length >= 40) {
      toast.error("Too many sub-parts", { description: "A question can have up to 40 sub-parts." });
      return;
    }
    partsArray.append(blankPart(partsArray.fields.length));
  };

  const removePart = (index: number) => rewriteParts((parts) => parts.filter((_, i) => i !== index));

  const movePart = (index: number, direction: -1 | 1) => {
    rewriteParts((parts) => {
      const target = index + direction;
      if (target < 0 || target >= parts.length) return parts;
      const copy = [...parts];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (imagesArray.fields.length + files.length > 12) {
      toast.error("Too many images", { description: "A question can have up to 12 images." });
      return;
    }
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        const result = await apiFetch<{ url: string }>("/api/upload", { method: "POST", body: formData });
        imagesArray.append({
          url: result.url,
          caption: "",
          language: null,
          order: imagesArray.fields.length,
        });
      }
      toast.success("Image uploaded");
    } catch (error) {
      toast.error("Image upload failed", { description: errorMessage(error) });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const toggleTopic = (topicId: string) => {
    const current = getValues("topicIds") ?? [];
    setValue(
      "topicIds",
      current.includes(topicId) ? current.filter((id) => id !== topicId) : [...current, topicId],
      { shouldDirty: true }
    );
  };

  const addTag = () => {
    const raw = tagInput.trim().replace(/^#+/, "");
    if (!raw) return;
    if (raw.length > 40) {
      toast.error("Tag is too long", { description: "Tags can be up to 40 characters." });
      return;
    }
    if (watchedTags.some((tag) => tag.toLowerCase() === raw.toLowerCase())) {
      setTagInput("");
      return;
    }
    if (watchedTags.length >= 40) {
      toast.error("Too many tags", { description: "A question can have up to 40 tags." });
      return;
    }
    setValue("tags", [...watchedTags, raw], { shouldDirty: true });
    setTagInput("");
  };

  async function resolvePaperId(): Promise<string | null> {
    if (paperChoice !== NEW_PAPER) {
      if (!paperChoice) {
        setPaperError("Choose a paper context, or create a new paper.");
        return null;
      }
      return paperChoice;
    }
    if (!newPaper.paperName.trim()) {
      setPaperError("Enter a paper name for the new paper context.");
      return null;
    }
    const yearNum = Number(newPaper.year);
    if (!Number.isInteger(yearNum) || yearNum < 1990 || yearNum > 2100) {
      setPaperError("Enter a valid year between 1990 and 2100 for the new paper.");
      return null;
    }
    const created = await apiFetch<PaperDTO>("/api/papers", {
      method: "POST",
      body: JSON.stringify({
        subjectId: paperSubjectId,
        year: yearNum,
        term: newPaper.term,
        paperName: newPaper.paperName.trim(),
        modelType: newPaper.modelType === NONE ? null : newPaper.modelType,
        language: newPaper.language === NONE ? null : newPaper.language,
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["papers"] });
    return created.id;
  }

  const saveMutation = useMutation({
    mutationFn: (payload: QuestionInput) =>
      mode === "edit" && initialQuestion
        ? apiFetch<QuestionDTO>(`/api/questions/${initialQuestion.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : apiFetch<QuestionDTO>("/api/questions", { method: "POST", body: JSON.stringify(payload) }),
  });

  const onSubmit = async (values: QuestionFormInput) => {
    setPaperError("");
    let paperId: string | null = null;
    try {
      paperId = await resolvePaperId();
    } catch (error) {
      toast.error("Could not create the paper context", { description: errorMessage(error) });
      return;
    }
    if (!paperId) return;

    const payload: QuestionInput = {
      paperId,
      questionNo: values.questionNo,
      questionTypeId: values.questionTypeId,
      difficulty: values.difficulty,
      marks: isMcq ? Number(values.marks) : totalMarks,
      textEn: values.textEn ?? "",
      textTa: values.textTa ?? "",
      explanationEn: isMcq ? values.explanationEn ?? "" : "",
      explanationTa: isMcq ? values.explanationTa ?? "" : "",
      options: isMcq
        ? (values.options ?? []).map((option, index) => ({
            label: (option.label || optionLabelFromIndex(index)).toUpperCase(),
            isCorrect: Boolean(option.isCorrect),
            textEn: option.textEn ?? "",
            textTa: option.textTa ?? "",
          }))
        : [],
      parts: isMcq
        ? []
        : (values.parts ?? []).map((part, index) => ({
            partLabel: partLabelFromIndex(index),
            marks: Number(part.marks),
            textEn: part.textEn ?? "",
            textTa: part.textTa ?? "",
            answerEn: part.answerEn ?? "",
            answerTa: part.answerTa ?? "",
          })),
      topicIds: values.topicIds ?? [],
      tags: values.tags ?? [],
      images: (values.images ?? []).map((image, index) => ({
        url: image.url,
        caption: image.caption?.trim() ? image.caption.trim() : null,
        language: image.language === "en" || image.language === "ta" ? image.language : null,
        order: index,
      })),
    };

    try {
      const saved = await saveMutation.mutateAsync(payload);
      toast.success(mode === "edit" ? "Question updated" : "Question added", {
        description:
          mode === "edit"
            ? "Generated papers keep their frozen snapshot and are not changed."
            : `${saved.questionType.name} · Q${saved.questionNo} · ${saved.marks} mark(s)`,
      });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      router.push(`/questions/${saved.id}`);
      router.refresh();
    } catch (error) {
      toast.error(mode === "edit" ? "Could not update question" : "Could not save question", {
        description: errorMessage(error),
      });
    }
  };

  const onInvalid = (formErrors: typeof errors) => {
    const message = firstIssue(formErrors);
    toast.error("Please check the form", { description: message ?? "Some fields need attention." });
  };

  const saving = saveMutation.isPending || isSubmitting;
  const optionError = firstIssue(errors.options);
  const partsError = firstIssue(errors.parts);
  const imageError = firstIssue(errors.images);

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
      <PageHeader
        eyebrow="Question Bank"
        title={mode === "edit" ? "Edit question" : "Add question"}
        description={
          mode === "edit"
            ? "Changes update the live question in the bank. Generated papers keep their frozen snapshot."
            : "Enter the question in English and Tamil. Choose a paper context, question type, topics and tags."
        }
        actions={
          <Button asChild variant="outline">
            <Link href={mode === "edit" && initialQuestion ? `/questions/${initialQuestion.id}` : "/questions"}>
              <ArrowLeft /> Cancel
            </Link>
          </Button>
        }
      />

      {questionTypes.length === 0 || subjects.length === 0 ? (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30">
          <CardContent className="flex gap-3 p-5 text-sm text-amber-900 dark:text-amber-200">
            <Info className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Setup is not finished yet</p>
              <p className="mt-1">
                You need at least one subject and one question type before adding questions. Ask an admin to create
                them in Administration → Subjects and Question Types.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Paper context */}
          <Card className="shadow-soft">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <FolderOpen className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle>Paper context</CardTitle>
                  <CardDescription>Where does this question come from? You can also create a new paper here.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="paper-context-subject">Subject</Label>
                  <Select value={paperSubjectId} onValueChange={handleSubjectChange}>
                    <SelectTrigger id="paper-context-subject">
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
                <div className="space-y-2">
                  <Label htmlFor="paper-context-paper">Paper</Label>
                  <Select value={paperChoice} onValueChange={setPaperChoice}>
                    <SelectTrigger id="paper-context-paper">
                      <SelectValue placeholder="Choose a paper" />
                    </SelectTrigger>
                    <SelectContent>
                      {currentPapers.map((paper) => (
                        <SelectItem key={paper.id} value={paper.id}>
                          {paper.year} · {paper.term} · {paper.paperName}
                        </SelectItem>
                      ))}
                      <SelectItem value={NEW_PAPER}>+ Create a new paper…</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {paperChoice === NEW_PAPER ? (
                <div className="space-y-4 rounded-xl border border-dashed bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">New paper details</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setNewPaper((prev) => ({ ...prev, term: "Uncategorized", paperName: "Uncategorized", modelType: "Other" }))
                      }
                    >
                      Use “Uncategorized”
                    </Button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="new-paper-name">Paper name</Label>
                      <Input
                        id="new-paper-name"
                        placeholder="e.g. 2024 Term 3 Test — Physics"
                        value={newPaper.paperName}
                        onChange={(event) => setNewPaper((prev) => ({ ...prev, paperName: event.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new-paper-year">Year</Label>
                      <Input
                        id="new-paper-year"
                        type="number"
                        inputMode="numeric"
                        min={1990}
                        max={2100}
                        value={newPaper.year}
                        onChange={(event) => setNewPaper((prev) => ({ ...prev, year: event.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new-paper-term">Term / category</Label>
                      <Select value={newPaper.term} onValueChange={(value) => setNewPaper((prev) => ({ ...prev, term: value }))}>
                        <SelectTrigger id="new-paper-term">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TERMS.map((term) => (
                            <SelectItem key={term} value={term}>
                              {term}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new-paper-model">Model type (optional)</Label>
                      <Select
                        value={newPaper.modelType}
                        onValueChange={(value) => setNewPaper((prev) => ({ ...prev, modelType: value }))}
                      >
                        <SelectTrigger id="new-paper-model">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>None</SelectItem>
                          {MODEL_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new-paper-language">Language (informational)</Label>
                      <Select
                        value={newPaper.language}
                        onValueChange={(value) => setNewPaper((prev) => ({ ...prev, language: value }))}
                      >
                        <SelectTrigger id="new-paper-language">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>Not specified</SelectItem>
                          {LANGUAGE_OPTIONS.map((lang) => (
                            <SelectItem key={lang} value={lang}>
                              {lang}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ) : null}

              {paperError ? (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
                  {paperError}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Question basics & stem */}
          <Card className="shadow-soft">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                  <FileQuestion className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <CardTitle>Question</CardTitle>
                  <CardDescription>Type, number, difficulty, marks and the bilingual question stem.</CardDescription>
                </div>
                {!isMcq && selectedType ? (
                  <Badge variant="secondary" className="hidden sm:inline-flex">
                    Total: {totalMarks} mark{totalMarks === 1 ? "" : "s"} from sub-parts
                  </Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="question-type">Question type</Label>
                  <Controller
                    control={control}
                    name="questionTypeId"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={handleTypeChange}>
                        <SelectTrigger id="question-type" aria-invalid={Boolean(errors.questionTypeId)}>
                          <SelectValue placeholder="Choose a type" />
                        </SelectTrigger>
                        <SelectContent>
                          {questionTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id}>
                              {type.name} {type.isMcq ? "· MCQ" : "· Written"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.questionTypeId ? (
                    <p className="text-xs font-medium text-destructive">{errors.questionTypeId.message}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="question-no">Question number</Label>
                  <Input
                    id="question-no"
                    placeholder="e.g. 1 or 2(a)"
                    aria-invalid={Boolean(errors.questionNo)}
                    {...register("questionNo")}
                  />
                  {errors.questionNo ? <p className="text-xs font-medium text-destructive">{errors.questionNo.message}</p> : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="question-difficulty">Difficulty</Label>
                  <Controller
                    control={control}
                    name="difficulty"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="question-difficulty">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EASY">Easy</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="HARD">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="question-marks">Marks</Label>
                  {isMcq ? (
                    <>
                      <Input
                        id="question-marks"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={500}
                        aria-invalid={Boolean(errors.marks)}
                        {...register("marks", { valueAsNumber: true })}
                      />
                      {errors.marks ? <p className="text-xs font-medium text-destructive">{errors.marks.message}</p> : null}
                    </>
                  ) : (
                    <>
                      <div
                        id="question-marks"
                        className="flex h-10 items-center justify-between rounded-lg border border-dashed bg-muted/40 px-3 text-sm"
                        aria-live="polite"
                      >
                        <span className="font-semibold text-foreground">{totalMarks}</span>
                        <span className="text-xs text-muted-foreground">auto from sub-parts</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Change marks on each sub-part below.</p>
                    </>
                  )}
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="question-text-en">Question text — English</Label>
                    <Badge variant="muted" className="text-[10px]">EN</Badge>
                  </div>
                  <Textarea
                    id="question-text-en"
                    rows={5}
                    placeholder="Type the question in English. You can leave this empty if you only use Tamil."
                    aria-invalid={Boolean(errors.textEn)}
                    {...register("textEn")}
                  />
                  {errors.textEn ? <p className="text-xs font-medium text-destructive">{errors.textEn.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="question-text-ta">Question text — Tamil</Label>
                    <Badge variant="muted" className="font-tamil text-[10px]">தமிழ்</Badge>
                  </div>
                  <Textarea
                    id="question-text-ta"
                    rows={5}
                    lang="ta"
                    className="font-tamil"
                    placeholder="வினாவைத் தமிழில் எழுதுக. தமிழ் மட்டும் பயன்படுத்தினால் ஆங்கிலத்தை வெற்றிடமாக விடலாம்."
                    aria-invalid={Boolean(errors.textTa)}
                    {...register("textTa")}
                  />
                  {errors.textTa ? <p className="text-xs font-medium text-destructive">{errors.textTa.message}</p> : null}
                </div>
              </div>
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                At least one language is required. Fill both for a fully bilingual question; exports fall back to the
                available language when one side is empty.
              </p>
            </CardContent>
          </Card>

          {/* Type-specific editor */}
          {isMcq ? (
            <Card className="shadow-soft">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-300">
                    <ListChecks className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <CardTitle>MCQ options & answer</CardTitle>
                    <CardDescription>Add 2 or more options, then mark exactly one correct answer.</CardDescription>
                  </div>
                  <Badge variant="secondary">{optionsArray.fields.length} options</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {optionsArray.fields.map((field, index) => {
                    const correct = correctIndex === index;
                    return (
                      <div
                        key={field.id}
                        className={cn(
                          "rounded-xl border p-3 transition-colors sm:p-4",
                          correct ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20" : "bg-muted/20"
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            aria-label={`Label for option ${index + 1}`}
                            className="h-9 w-16 text-center font-bold uppercase"
                            maxLength={4}
                            {...register(`options.${index}.label`)}
                          />
                          <button
                            type="button"
                            role="radio"
                            aria-checked={correct}
                            onClick={() => markCorrect(index)}
                            className={cn(
                              "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
                              correct
                                ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                                : "border-input bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                            )}
                          >
                            <CircleCheck className="h-4 w-4" />
                            {correct ? "Correct answer" : "Mark correct"}
                          </button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="ml-auto text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950"
                            onClick={() => removeOption(index)}
                            aria-label={`Remove option ${index + 1}`}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label htmlFor={`option-en-${field.id}`} className="text-xs text-muted-foreground">
                              English
                            </Label>
                            <Input
                              id={`option-en-${field.id}`}
                              placeholder="Option text in English"
                              {...register(`options.${index}.textEn`)}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor={`option-ta-${field.id}`} className="text-xs text-muted-foreground">
                              Tamil
                            </Label>
                            <Input
                              id={`option-ta-${field.id}`}
                              lang="ta"
                              className="font-tamil"
                              placeholder="விருப்பத் தேர்வு (தமிழ்)"
                              {...register(`options.${index}.textTa`)}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {optionError ? (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
                    {optionError}
                  </p>
                ) : null}
                <Button type="button" variant="outline" onClick={addOption} disabled={optionsArray.fields.length >= 12}>
                  <Plus /> Add option
                </Button>

                <div className="grid gap-5 border-t pt-5 lg:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="explanation-en">Explanation — English (optional)</Label>
                    <Textarea
                      id="explanation-en"
                      rows={3}
                      placeholder="Why is the correct option right? Shown in the answer key."
                      {...register("explanationEn")}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="explanation-ta">Explanation — Tamil (optional)</Label>
                    <Textarea
                      id="explanation-ta"
                      rows={3}
                      lang="ta"
                      className="font-tamil"
                      placeholder="சரியான விடைக்கான விளக்கம் (தமிழ்)."
                      {...register("explanationTa")}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="shadow-soft">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
                    <PenLine className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <CardTitle>Sub-parts & model answers</CardTitle>
                    <CardDescription>
                      Add parts (a, b, c…). Each part has its own marks and a model answer for the answer key.
                    </CardDescription>
                  </div>
                  <Badge variant="secondary">{partsArray.fields.length} parts</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {partsArray.fields.map((field, index) => (
                  <div key={field.id} className="rounded-xl border bg-muted/20 p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                        ({partLabelFromIndex(index)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Label htmlFor={`part-marks-${field.id}`} className="text-xs text-muted-foreground">
                          Marks
                        </Label>
                        <Input
                          id={`part-marks-${field.id}`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={200}
                          className="h-9 w-20"
                          aria-invalid={Boolean((errors.parts as Record<string, unknown> | undefined)?.[index])}
                          {...register(`parts.${index}.marks`, { valueAsNumber: true })}
                        />
                      </div>
                      <div className="ml-auto flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => movePart(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move part ${partLabelFromIndex(index)} up`}
                        >
                          <ChevronUp />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => movePart(index, 1)}
                          disabled={index === partsArray.fields.length - 1}
                          aria-label={`Move part ${partLabelFromIndex(index)} down`}
                        >
                          <ChevronDown />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950"
                          onClick={() => removePart(index)}
                          disabled={partsArray.fields.length <= 1}
                          aria-label={`Remove part ${partLabelFromIndex(index)}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={`part-en-${field.id}`} className="text-xs text-muted-foreground">
                          Part text — English
                        </Label>
                        <Textarea
                          id={`part-en-${field.id}`}
                          rows={2}
                          placeholder="What should the student do in this part?"
                          {...register(`parts.${index}.textEn`)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`part-ta-${field.id}`} className="text-xs text-muted-foreground">
                          Part text — Tamil
                        </Label>
                        <Textarea
                          id={`part-ta-${field.id}`}
                          rows={2}
                          lang="ta"
                          className="font-tamil"
                          placeholder="இந்தப் பகுதியில் மாணவர் செய்ய வேண்டியது (தமிழ்)."
                          {...register(`parts.${index}.textTa`)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`answer-en-${field.id}`} className="text-xs text-muted-foreground">
                          Model answer — English
                        </Label>
                        <Textarea
                          id={`answer-en-${field.id}`}
                          rows={3}
                          placeholder="Model answer for the answer key (English)."
                          {...register(`parts.${index}.answerEn`)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`answer-ta-${field.id}`} className="text-xs text-muted-foreground">
                          Model answer — Tamil
                        </Label>
                        <Textarea
                          id={`answer-ta-${field.id}`}
                          rows={3}
                          lang="ta"
                          className="font-tamil"
                          placeholder="விடைக் குறிப்பிற்கான மாதிரி விடை (தமிழ்)."
                          {...register(`parts.${index}.answerTa`)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {partsError ? (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
                    {partsError}
                  </p>
                ) : null}
                <Button type="button" variant="outline" onClick={addPart} disabled={partsArray.fields.length >= 40}>
                  <Plus /> Add sub-part
                </Button>
                {!selectedType ? <p className="text-sm text-muted-foreground">Choose a question type to configure its parts.</p> : null}
              </CardContent>
            </Card>
          )}

          {/* Images */}
          <Card className="shadow-soft">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                  <ImagePlus className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle>Diagrams & images</CardTitle>
                  <CardDescription>
                    Upload diagrams, graphs or photos. PNG, JPG, WebP or GIF, up to 6 MB each.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-3 rounded-xl border border-dashed bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-card shadow-sm">
                    {uploading ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <Upload className="h-5 w-5 text-primary" />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{uploading ? "Uploading…" : "Add an image"}</p>
                    <p className="text-xs text-muted-foreground">The image is stored and embedded in PDF and Word exports.</p>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  id="question-images"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  className="sr-only"
                  onChange={(event) => void handleFiles(event.target.files)}
                />
                <Button
                  type="button"
                  variant="outline"
                  loading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={imagesArray.fields.length >= 12}
                >
                  <ImagePlus /> Choose images
                </Button>
              </div>
              {imageError ? (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
                  {imageError}
                </p>
              ) : null}
              {watchedImages.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {imagesArray.fields.map((field, index) => (
                    <div key={field.id} className="overflow-hidden rounded-xl border bg-card">
                      <div className="flex h-36 items-center justify-center bg-muted/40 p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={watchedImages[index]?.url}
                          alt={watchedImages[index]?.caption || `Uploaded image ${index + 1}`}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="space-y-3 border-t p-3">
                        <div className="space-y-1.5">
                          <Label htmlFor={`image-caption-${field.id}`} className="text-xs text-muted-foreground">
                            Caption (optional)
                          </Label>
                          <Input id={`image-caption-${field.id}`} placeholder="e.g. Figure 1" {...register(`images.${index}.caption`)} />
                        </div>
                        <div className="flex items-end gap-2">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <Label htmlFor={`image-language-${field.id}`} className="text-xs text-muted-foreground">
                              Language
                            </Label>
                            <Controller
                              control={control}
                              name={`images.${index}.language`}
                              render={({ field: langField }) => (
                                <Select
                                  value={langField.value ?? NONE}
                                  onValueChange={(value) => langField.onChange(value === NONE ? null : value)}
                                >
                                  <SelectTrigger id={`image-language-${field.id}`} className="h-9">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value={NONE}>Neutral (all languages)</SelectItem>
                                    <SelectItem value="en">English only</SelectItem>
                                    <SelectItem value="ta">Tamil only</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={index === 0}
                            onClick={() => imagesArray.move(index, index - 1)}
                            aria-label="Move image up"
                          >
                            <ChevronUp />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={index === imagesArray.fields.length - 1}
                            onClick={() => imagesArray.move(index, index + 1)}
                            aria-label="Move image down"
                          >
                            <ChevronDown />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950"
                            onClick={() => imagesArray.remove(index)}
                            aria-label="Remove image"
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Topics & tags */}
          <Card className="shadow-soft">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
                  <Tags className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle>Topics & tags</CardTitle>
                  <CardDescription>Pick topics from the subject tree and add free-form tags for quick filtering.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Topics</Label>
                  <span className="text-xs text-muted-foreground">{watchedTopicIds.length} selected</span>
                </div>
                {flatTopics.length === 0 ? (
                  <p className="rounded-lg border border-dashed bg-muted/20 p-3 text-sm text-muted-foreground">
                    No topics exist for {currentSubject?.nameEn ?? "this subject"} yet. Ask an admin to add topics.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border bg-muted/10 p-2 thin-scroll">
                    {flatTopics.map((topic) => {
                      const checked = watchedTopicIds.includes(topic.id);
                      const checkboxId = `topic-${topic.id}`;
                      return (
                        <label
                          key={topic.id}
                          htmlFor={checkboxId}
                          className={cn(
                            "flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60",
                            checked && "bg-accent/70"
                          )}
                          style={{ paddingLeft: `${8 + topic.depth * 20}px` }}
                        >
                          <Checkbox
                            id={checkboxId}
                            checked={checked}
                            onCheckedChange={() => toggleTopic(topic.id)}
                            className="mt-0.5"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium leading-tight text-foreground">{topic.nameEn}</span>
                            {topic.nameTa ? (
                              <span className="font-tamil block text-xs text-muted-foreground">{topic.nameTa}</span>
                            ) : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <ListTree className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Selecting a parent topic also covers its subtopics when filtering by topic.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="tag-input">Tags</Label>
                  <span className="text-xs text-muted-foreground">{watchedTags.length} added</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    id="tag-input"
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === ",") {
                        event.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder="e.g. kinematics, 2024, calculation"
                    maxLength={48}
                  />
                  <Button type="button" variant="outline" onClick={addTag}>
                    <Plus /> Add
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Press Enter or comma to add. Tags are kept as typed, without duplicates.</p>
                {watchedTags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {watchedTags.map((tag, index) => (
                      <span
                        key={`${tag}-${index}`}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm font-medium text-foreground shadow-sm"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => setValue("tags", watchedTags.filter((_, i) => i !== index), { shouldDirty: true })}
                          className="rounded-full p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          aria-label={`Remove tag ${tag}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed bg-muted/20 p-3 text-sm text-muted-foreground">
                    No tags yet. Tags help you find questions quickly later.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t bg-background/90 px-4 py-3 backdrop-blur-md safe-bottom sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button asChild variant="outline" className="sm:w-auto">
            <Link href={mode === "edit" && initialQuestion ? `/questions/${initialQuestion.id}` : "/questions"}>
              <ArrowLeft /> Cancel
            </Link>
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {!isMcq && selectedType ? (
              <span className="text-center text-xs font-medium text-muted-foreground sm:mr-2 sm:text-right">
                {partsArray.fields.length} sub-part(s) · {totalMarks} mark(s)
              </span>
            ) : null}
            <Button
              type="submit"
              size="lg"
              loading={saving}
              disabled={questionTypes.length === 0 || subjects.length === 0}
              className="w-full sm:w-auto"
            >
              {!saving ? <Save /> : null}
              {saving ? "Saving…" : mode === "edit" ? "Save changes" : "Save question"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
