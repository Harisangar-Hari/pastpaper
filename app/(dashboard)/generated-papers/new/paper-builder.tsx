"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  FileText,
  FilterX,
  FolderOpen,
  GripVertical,
  Image as ImageIcon,
  Info,
  ListChecks,
  Loader2,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  BuilderItem,
  BuilderSection,
  DifficultyValue,
  GeneratedPaperDTO,
  LanguageValue,
  NumberingValue,
  PaginatedQuestions,
  PaperDTO,
  QuestionDTO,
  QuestionFilters,
  QuestionTypeDTO,
  SubjectDTO,
  TopicDTO,
} from "@/lib/types";
import { generatedPaperInputSchema, type GeneratedPaperInput } from "@/lib/validations";
import { apiFetch, errorMessage } from "@/lib/client";
import {
  DIFFICULTY_META,
  buildTopicTree,
  flattenTopicTree,
  pickText,
} from "@/lib/question-utils";
import { cn } from "@/lib/utils";
import { effectiveItemMarks, useBuilderStore } from "@/lib/stores/builder-store";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { CardListSkeleton } from "@/components/skeletons";
import { QuestionPreview } from "@/components/questions/question-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const ALL = "all";
const PAGE_SIZE = 6;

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

function MarksOverrideInput({ item }: { item: BuilderItem }) {
  const setMarksOverride = useBuilderStore((state) => state.setMarksOverride);
  const [raw, setRaw] = React.useState(item.marksOverride !== null ? String(item.marksOverride) : "");
  const invalid = item.marksOverride !== null && (item.marksOverride < 1 || item.marksOverride > 500);

  return (
    <Input
      id={`override-${item.question.id}`}
      inputMode="numeric"
      aria-label={`Marks override for question ${item.question.questionNo}`}
      aria-invalid={invalid}
      title="Leave blank to use the original marks"
      className="h-8 text-xs"
      placeholder={`Original (${item.question.marks})`}
      value={raw}
      onChange={(event) => {
        const cleaned = event.target.value.replace(/[^\d]/g, "").slice(0, 4);
        setRaw(cleaned);
        if (cleaned === "") setMarksOverride(item.question.id, null);
        else setMarksOverride(item.question.id, Number(cleaned));
      }}
    />
  );
}

function SortableCartItem({
  item,
  sections,
  previewLanguage,
}: {
  item: BuilderItem;
  sections: BuilderSection[];
  previewLanguage: "en" | "ta";
}) {
  const removeItem = useBuilderStore((state) => state.removeItem);
  const setItemSection = useBuilderStore((state) => state.setItemSection);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.question.id });
  const q = item.question;
  const text = pickText(q.translations, previewLanguage, "questionText").text;
  const effective = effectiveItemMarks(item);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 40 : undefined }}
      className={cn(
        "relative rounded-xl border bg-card p-2.5 shadow-sm transition-shadow sm:p-3",
        isDragging && "shadow-xl ring-2 ring-primary/30"
      )}
    >
      <div className="flex items-start gap-1.5">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder question ${q.questionNo}`}
          className="mt-0.5 cursor-grab touch-none rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">Q{q.questionNo}</Badge>
            <Badge variant="secondary">{q.questionType.name}</Badge>
            <span className="ml-auto whitespace-nowrap text-xs font-semibold text-primary">
              {effective} mark{effective === 1 ? "" : "s"}
              {item.marksOverride !== null ? " *" : ""}
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-foreground">{text}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div className="min-w-0 space-y-1">
              <Label htmlFor={`section-${q.id}`} className="text-[11px] font-medium text-muted-foreground">
                Section
              </Label>
              <Select value={item.sectionId} onValueChange={(value) => setItemSection(q.id, value)}>
                <SelectTrigger id={`section-${q.id}`} className="h-8 text-xs">
                  <SelectValue placeholder="Section" />
                </SelectTrigger>
                <SelectContent>
                  {sections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.title.trim() || "Untitled section"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1">
              <Label htmlFor={`override-${q.id}`} className="text-[11px] font-medium text-muted-foreground">
                Marks override
              </Label>
              <MarksOverrideInput item={item} />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => removeItem(q.id)}
          aria-label={`Remove question ${q.questionNo} from paper`}
          className="rounded-md p-1 text-muted-foreground transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function CartPanel({
  onGenerate,
  generating,
  formError,
}: {
  onGenerate: () => void;
  generating: boolean;
  formError: string;
}) {
  const items = useBuilderStore((state) => state.items);
  const sections = useBuilderStore((state) => state.sections);
  const meta = useBuilderStore((state) => state.meta);
  const addSection = useBuilderStore((state) => state.addSection);
  const renameSection = useBuilderStore((state) => state.renameSection);
  const removeSection = useBuilderStore((state) => state.removeSection);
  const reorderItems = useBuilderStore((state) => state.reorderItems);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const total = items.reduce((sum, item) => sum + effectiveItemMarks(item), 0);
  const previewLanguage: "en" | "ta" = meta.language === "ta" ? "ta" : "en";

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) reorderItems(String(active.id), String(over.id));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b px-4 py-4 pr-12 sm:px-5 sm:pr-12">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShoppingCart className="h-4 w-4" />
          </span>
          <h2 className="text-base font-semibold text-foreground">Selected questions</h2>
          <Badge variant="secondary" className="ml-auto">
            {items.length}
          </Badge>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          Drag to reorder. Each question can go into any section. Marks override is optional.
        </p>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4 thin-scroll sm:p-5">
        <section aria-label="Sections">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sections</h3>
            <span className="text-[11px] text-muted-foreground">{sections.length} section(s)</span>
          </div>
          <div className="space-y-2">
            {sections.map((section, index) => {
              const count = items.filter((item) => item.sectionId === section.id).length;
              return (
                <div key={section.id} className="flex items-center gap-1.5">
                  <Input
                    aria-label={`Title of section ${index + 1}`}
                    value={section.title}
                    onChange={(event) => renameSection(section.id, event.target.value)}
                    placeholder={`Section ${String.fromCharCode(65 + index)}`}
                    maxLength={160}
                    className="h-9 flex-1 text-sm"
                  />
                  <span className="w-6 shrink-0 text-center text-[11px] font-medium text-muted-foreground" title={`${count} question(s) in this section`}>
                    {count}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeSection(section.id)}
                    disabled={sections.length <= 1}
                    aria-label={`Remove section ${section.title || index + 1}`}
                    title={sections.length <= 1 ? "A paper needs at least one section" : "Remove section (its questions move to the first section)"}
                    className="text-muted-foreground hover:text-rose-600"
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
          </div>
          <Button type="button" variant="outline" size="sm" className="mt-2 w-full" onClick={() => addSection()}>
            <Plus /> Add section
          </Button>
        </section>

        <section aria-label="Selected questions list">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order in paper</h3>
            {items.length > 0 ? <span className="text-[11px] text-muted-foreground">Top = first</span> : null}
          </div>
          {items.length === 0 ? (
            <EmptyState
              compact
              icon={ShoppingCart}
              title="No questions selected"
              description="Use the filters and press “Add to paper” on any question. It will appear here in order."
            />
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={items.map((item) => item.question.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-2.5">
                  {items.map((item) => (
                    <SortableCartItem
                      key={item.question.id}
                      item={item}
                      sections={sections}
                      previewLanguage={previewLanguage}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </section>
      </div>

      <div className="border-t bg-muted/30 p-4 sm:p-5">
        {formError ? (
          <p
            role="alert"
            className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium leading-relaxed text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {formError}
          </p>
        ) : null}
        <dl className="mb-3 space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Questions</dt>
            <dd className="font-semibold text-foreground">{items.length}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Total marks</dt>
            <dd className="text-xl font-bold text-primary">{total}</dd>
          </div>
        </dl>
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={onGenerate}
          loading={generating}
          disabled={items.length === 0}
        >
          {!generating ? <Sparkles /> : null}
          {generating ? "Generating…" : "Generate paper"}
        </Button>
        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted-foreground">
          Generating freezes the current question content and order into a snapshot. Later edits to source questions
          will not change this paper.
        </p>
      </div>
    </div>
  );
}

export function PaperBuilder({
  subjects,
  topics,
  questionTypes,
}: {
  subjects: SubjectDTO[];
  topics: TopicDTO[];
  questionTypes: QuestionTypeDTO[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const store = useBuilderStore();
  const { meta, sections, items, setMeta, setSubject, toggleItem } = store;

  const initialSubjectId = subjects[0]?.id ?? "";
  const [filters, setFilters] = React.useState<QuestionFilters>({});
  const [numeric, setNumeric] = React.useState({ yearFrom: "", yearTo: "", marksMin: "", marksMax: "" });
  const [searchInput, setSearchInput] = React.useState("");
  const deferredSearch = React.useDeferredValue(searchInput);
  const [page, setPage] = React.useState(1);
  const [viewLang, setViewLang] = React.useState<"en" | "ta">("en");
  const [showFilters, setShowFilters] = React.useState(false);
  const [previewQuestion, setPreviewQuestion] = React.useState<QuestionDTO | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = React.useState(false);
  const [formError, setFormError] = React.useState("");

  // Start from a clean builder each time the page is opened.
  React.useEffect(() => {
    useBuilderStore.getState().reset(initialSubjectId);
  }, [initialSubjectId]);

  // Filters are subject-specific, so start fresh when the subject changes.
  React.useEffect(() => {
    setFilters({});
    setNumeric({ yearFrom: "", yearTo: "", marksMin: "", marksMax: "" });
    setSearchInput("");
    setPage(1);
    setFormError("");
  }, [meta.subjectId]);

  React.useEffect(() => {
    setPage(1);
  }, [deferredSearch]);

  const papersQuery = useQuery({
    queryKey: ["papers", "builder", meta.subjectId],
    queryFn: () => apiFetch<PaperDTO[]>(`/api/papers?subjectId=${encodeURIComponent(meta.subjectId)}`),
    enabled: Boolean(meta.subjectId),
  });
  const tagsQuery = useQuery({
    queryKey: ["tags", meta.subjectId],
    queryFn: () => apiFetch<{ tags: string[] }>(`/api/tags?subjectId=${encodeURIComponent(meta.subjectId)}`),
    enabled: Boolean(meta.subjectId),
  });

  const listParams = React.useMemo(() => {
    const params = new URLSearchParams();
    if (meta.subjectId) params.set("subjectId", meta.subjectId);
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
  }, [meta.subjectId, filters, deferredSearch, page]);

  const questionsQuery = useQuery({
    queryKey: ["builder-questions", listParams],
    queryFn: () => apiFetch<PaginatedQuestions>(`/api/questions?${listParams}`),
    enabled: Boolean(meta.subjectId),
  });

  const papers = papersQuery.data ?? [];
  const tags = tagsQuery.data?.tags ?? [];
  const termOptions = React.useMemo(
    () => [...new Set(papers.map((p) => p.term))].sort((a, b) => a.localeCompare(b)).map((term) => ({ value: term, label: term })),
    [papers]
  );
  const topicOptions = React.useMemo(() => {
    const relevant = topics.filter((topic) => topic.subjectId === meta.subjectId);
    return flattenTopicTree(buildTopicTree(relevant)).map((topic) => ({
      value: topic.id,
      label: `${"— ".repeat(topic.depth)}${topic.nameEn}`,
    }));
  }, [topics, meta.subjectId]);

  const setFilter = (key: keyof QuestionFilters, value: string | number | undefined) => {
    setPage(1);
    setFormError("");
    setFilters((prev) => {
      const next = { ...prev } as Record<string, unknown>;
      if (value === "" || value === undefined) delete next[key];
      else next[key] = value;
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
    setNumeric({ yearFrom: "", yearTo: "", marksMin: "", marksMax: "" });
    setSearchInput("");
    setPage(1);
  };

  const createMutation = useMutation({
    mutationFn: (payload: GeneratedPaperInput) =>
      apiFetch<GeneratedPaperDTO>("/api/generated-papers", { method: "POST", body: JSON.stringify(payload) }),
  });

  const handleGenerate = async () => {
    setFormError("");
    const fail = (message: string) => {
      setFormError(message);
      toast.error("Paper not generated yet", { description: message });
    };

    if (!meta.subjectId) return fail("Choose a subject for the paper.");
    if (meta.title.trim().length < 2) return fail("Enter a paper title (at least 2 characters).");
    if (items.length === 0) return fail("Add at least one question to the paper.");

    const badOverride = items.find(
      (item) => item.marksOverride !== null && (!Number.isInteger(item.marksOverride) || item.marksOverride < 1 || item.marksOverride > 500)
    );
    if (badOverride) {
      return fail(`Marks override for Q${badOverride.question.questionNo} must be a whole number between 1 and 500. Clear it to use the original marks.`);
    }

    let duration: number | null = null;
    if (meta.durationMinutes.trim() !== "") {
      const parsed = Number(meta.durationMinutes);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
        return fail("Duration must be a whole number of minutes between 1 and 1000, or left empty.");
      }
      duration = parsed;
    }

    const builtSections = sections.map((section) => ({
      title: section.title.trim(),
      questions: items
        .filter((item) => item.sectionId === section.id)
        .map((item) => ({ questionId: item.question.id, marksOverride: item.marksOverride })),
    }));
    const nonEmptySections = builtSections.filter((section) => section.questions.length > 0);
    if (nonEmptySections.length === 0) return fail("Assign at least one selected question to a section.");
    if (nonEmptySections.some((section) => section.title.length === 0)) {
      return fail("Every section that has questions needs a title.");
    }

    const payload: GeneratedPaperInput = {
      title: meta.title.trim(),
      subjectId: meta.subjectId,
      durationMinutes: duration,
      instructionsEn: meta.instructionsEn.trim() || null,
      instructionsTa: meta.instructionsTa.trim() || null,
      language: meta.language,
      numberingMode: meta.numberingMode,
      sections: nonEmptySections,
    };
    const parsed = generatedPaperInputSchema.safeParse(payload);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the paper details and try again.");

    try {
      const paper = await createMutation.mutateAsync(parsed.data);
      toast.success("Paper generated", {
        description: `${paper.questions.length} question(s) · ${paper.totalMarks} marks frozen into a snapshot.`,
      });
      queryClient.invalidateQueries({ queryKey: ["generated-papers"] });
      setMobileCartOpen(false);
      router.push(`/generated-papers/${paper.id}`);
      router.refresh();
    } catch (error) {
      const message = errorMessage(error);
      setFormError(message);
      toast.error("Could not generate paper", { description: message });
    }
  };

  const resultItems = questionsQuery.data?.items ?? [];
  const total = questionsQuery.data?.total ?? 0;
  const totalPages = questionsQuery.data?.totalPages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const selectedIds = new Set(items.map((item) => item.question.id));
  const cartTotal = items.reduce((sum, item) => sum + effectiveItemMarks(item), 0);
  const isRefreshing = questionsQuery.isFetching && !questionsQuery.isLoading;
  const activeFilterCount = Object.keys(filters).length + (searchInput.trim() ? 1 : 0);

  React.useEffect(() => {
    if (questionsQuery.data && questionsQuery.data.items.length === 0 && page > 1 && !questionsQuery.isFetching) {
      setPage((p) => Math.max(1, p - 1));
    }
  }, [questionsQuery.data, questionsQuery.isFetching, page]);

  const goToPage = (next: number) => {
    setPage(Math.min(Math.max(1, next), totalPages));
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      window.setTimeout(() => document.getElementById("builder-results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  };

  return (
    <div className="pb-28 xl:pb-0">
      <PageHeader
        eyebrow="Generate paper"
        title="Build a generated paper"
        description="Set the paper details, filter the question bank, add questions to the cart, arrange them into sections, then freeze the paper with Generate."
        actions={
          <Button asChild variant="outline">
            <Link href="/generated-papers">
              <FileText /> Generated papers
            </Link>
          </Button>
        }
      />

      {subjects.length === 0 ? (
        <Card className="mb-5 border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30">
          <CardContent className="flex flex-col gap-3 p-5 text-sm text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">No subjects exist yet</p>
                <p className="mt-0.5">An admin needs to create at least one subject before a paper can be generated.</p>
              </div>
            </div>
            <Button asChild variant="outline" className="shrink-0">
              <Link href="/subjects">Go to Subjects</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          {/* Paper details */}
          <Card className="shadow-soft">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <FilePlus2 className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle>Paper details</CardTitle>
                  <CardDescription>Title, subject, duration, instructions and default export settings.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="builder-title">Paper title</Label>
                <Input
                  id="builder-title"
                  value={meta.title}
                  onChange={(event) => setMeta({ title: event.target.value })}
                  placeholder="e.g. 2025 Physics Model Paper 1"
                  maxLength={200}
                  aria-invalid={Boolean(formError && meta.title.trim().length < 2)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="builder-subject">Subject</Label>
                <Select
                  value={meta.subjectId}
                  onValueChange={(value) => {
                    if (value !== meta.subjectId) setSubject(value);
                  }}
                  disabled={items.length > 0 || subjects.length === 0}
                >
                  <SelectTrigger id="builder-subject">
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
                <p className="text-xs text-muted-foreground">
                  {items.length > 0
                    ? "Remove all selected questions to change the subject."
                    : "Only questions from this subject can be added."}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="builder-duration">Duration (minutes)</Label>
                <Input
                  id="builder-duration"
                  inputMode="numeric"
                  placeholder="e.g. 120 (leave blank for none)"
                  value={meta.durationMinutes}
                  onChange={(event) => setMeta({ durationMinutes: event.target.value.replace(/[^\d]/g, "").slice(0, 4) })}
                />
                <p className="text-xs text-muted-foreground">Shown on the paper header as “Time”.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="builder-language">Export language</Label>
                <Select value={meta.language} onValueChange={(value) => setMeta({ language: value as LanguageValue })}>
                  <SelectTrigger id="builder-language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English only</SelectItem>
                    <SelectItem value="ta">Tamil only</SelectItem>
                    <SelectItem value="both">English + Tamil</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">You can still switch language on the generated paper page.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="builder-numbering">Question numbering</Label>
                <Select
                  value={meta.numberingMode}
                  onValueChange={(value) => setMeta({ numberingMode: value as NumberingValue })}
                >
                  <SelectTrigger id="builder-numbering">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto: 1, 2, 3…</SelectItem>
                    <SelectItem value="preserve">Preserve original numbers</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Auto numbers continuously across sections.</p>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="builder-instr-en">Instructions — English (optional)</Label>
                <Textarea
                  id="builder-instr-en"
                  rows={2}
                  value={meta.instructionsEn}
                  onChange={(event) => setMeta({ instructionsEn: event.target.value })}
                  placeholder="e.g. Answer all questions. Write your answers clearly."
                  maxLength={5000}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="builder-instr-ta">Instructions — Tamil (optional)</Label>
                <Textarea
                  id="builder-instr-ta"
                  rows={2}
                  lang="ta"
                  className="font-tamil"
                  value={meta.instructionsTa}
                  onChange={(event) => setMeta({ instructionsTa: event.target.value })}
                  placeholder="எ.கா. எல்லா வினாக்களுக்கும் விடையளிக்க."
                  maxLength={5000}
                />
              </div>
            </CardContent>
          </Card>

          {/* Filters */}
          <Card className="shadow-soft">
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                <div className="min-w-0 flex-1 space-y-2">
                  <Label htmlFor="builder-search">Search question text (English + Tamil)</Label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="builder-search"
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="Search in English or Tamil…"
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
                    aria-controls="builder-filters"
                  >
                    <ListChecks /> More filters
                    {activeFilterCount > 0 ? (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                        {activeFilterCount}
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
                id="builder-filters"
                className={cn(
                  "mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3",
                  !showFilters && "hidden lg:grid"
                )}
              >
                <SelectFilter
                  id="builder-term"
                  label="Term / model"
                  value={filters.term ?? ""}
                  onChange={(value) => setFilter("term", value)}
                  options={termOptions}
                  placeholder="All terms"
                />
                <SelectFilter
                  id="builder-type"
                  label="Question type"
                  value={filters.questionTypeId ?? ""}
                  onChange={(value) => setFilter("questionTypeId", value)}
                  options={questionTypes.map((type) => ({ value: type.id, label: `${type.name}${type.isMcq ? " (MCQ)" : ""}` }))}
                  placeholder="All types"
                />
                <SelectFilter
                  id="builder-topic"
                  label="Topic (includes subtopics)"
                  value={filters.topicId ?? ""}
                  onChange={(value) => setFilter("topicId", value)}
                  options={topicOptions}
                  placeholder="All topics"
                />
                <SelectFilter
                  id="builder-tag"
                  label="Tag"
                  value={filters.tag ?? ""}
                  onChange={(value) => setFilter("tag", value)}
                  options={tags.map((tag) => ({ value: tag, label: `#${tag}` }))}
                  placeholder="All tags"
                />
                <div className="space-y-2">
                  <Label htmlFor="builder-difficulty">Difficulty</Label>
                  <Select
                    value={filters.difficulty ?? ALL}
                    onValueChange={(value) => setFilter("difficulty", value === ALL ? "" : (value as DifficultyValue))}
                  >
                    <SelectTrigger id="builder-difficulty">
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
                  <Label htmlFor="builder-year-from">Year from</Label>
                  <Input
                    id="builder-year-from"
                    inputMode="numeric"
                    placeholder="e.g. 2020"
                    value={numeric.yearFrom}
                    onChange={(event) => onNumericChange("yearFrom", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="builder-year-to">Year to</Label>
                  <Input
                    id="builder-year-to"
                    inputMode="numeric"
                    placeholder="e.g. 2026"
                    value={numeric.yearTo}
                    onChange={(event) => onNumericChange("yearTo", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="builder-marks-min">Marks min</Label>
                  <Input
                    id="builder-marks-min"
                    inputMode="numeric"
                    placeholder="e.g. 1"
                    value={numeric.marksMin}
                    onChange={(event) => onNumericChange("marksMin", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="builder-marks-max">Marks max</Label>
                  <Input
                    id="builder-marks-max"
                    inputMode="numeric"
                    placeholder="e.g. 10"
                    value={numeric.marksMax}
                    onChange={(event) => onNumericChange("marksMax", event.target.value)}
                  />
                </div>
                {hasActiveFilters ? (
                  <div className="flex items-end sm:col-span-2 lg:col-span-3">
                    <Button type="button" variant="outline" onClick={clearFilters} className="w-full sm:w-auto">
                      <FilterX /> Clear all filters
                    </Button>
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <div id="builder-results" className="scroll-mt-24">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Questions</h2>
                <p className="text-xs text-muted-foreground">
                  {questionsQuery.data
                    ? `Showing ${from}–${to} of ${total} question${total === 1 ? "" : "s"}${activeFilterCount ? " matching your filters" : ""}`
                    : "Loading questions…"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Preview in</span>
                <div className="flex rounded-lg border bg-muted p-0.5" role="group" aria-label="Preferred question language">
                  <button
                    type="button"
                    onClick={() => setViewLang("en")}
                    aria-pressed={viewLang === "en"}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-semibold transition",
                      viewLang === "en" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewLang("ta")}
                    aria-pressed={viewLang === "ta"}
                    className={cn(
                      "font-tamil rounded-md px-2.5 py-1 text-xs font-semibold transition",
                      viewLang === "ta" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    தமிழ்
                  </button>
                </div>
              </div>
            </div>

            {!meta.subjectId ? (
              <EmptyState icon={FolderOpen} title="Choose a subject first" description="Questions are filtered by the subject chosen in Paper details." />
            ) : questionsQuery.isLoading ? (
              <CardListSkeleton count={4} />
            ) : questionsQuery.isError ? (
              <EmptyState
                icon={FolderOpen}
                title="Could not load questions"
                description={errorMessage(questionsQuery.error) || "Check your connection and try again."}
                action={<Button onClick={() => questionsQuery.refetch()}>Try again</Button>}
              />
            ) : total === 0 ? (
              hasActiveFilters ? (
                <EmptyState
                  icon={FilterX}
                  title="No questions match these filters"
                  description="Try a wider year or marks range, a different topic, or clear the search text."
                  action={
                    <Button variant="outline" onClick={clearFilters}>
                      <FilterX /> Clear all filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={FilePlus2}
                  title="No questions in this subject yet"
                  description="Add a question to this subject first, then come back to assemble a paper."
                  action={
                    <Button asChild>
                      <Link href="/questions/new">
                        <Plus /> Add a question
                      </Link>
                    </Button>
                  }
                />
              )
            ) : (
              <>
                {isRefreshing ? (
                  <div className="mb-2 flex justify-end">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating…
                    </span>
                  </div>
                ) : null}
                <div className={cn("space-y-3 transition-opacity", isRefreshing && "opacity-60")}>
                  {resultItems.map((q) => {
                    const selected = selectedIds.has(q.id);
                    const diff = DIFFICULTY_META[q.difficulty];
                    const { text, usedLanguage } = pickText(q.translations, viewLang, "questionText");
                    return (
                      <Card
                        key={q.id}
                        className={cn(
                          "p-4 shadow-soft transition-colors",
                          selected && "border-primary/50 bg-primary/[0.025] ring-1 ring-primary/15"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={selected}
                            aria-label={selected ? `Remove question ${q.questionNo} from paper` : `Add question ${q.questionNo} to paper`}
                            onClick={() => toggleItem(q)}
                            className={cn(
                              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border shadow-sm transition",
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-input bg-card hover:border-primary"
                            )}
                          >
                            {selected ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge>{q.questionType.name}</Badge>
                              <Badge variant="outline">Q{q.questionNo}</Badge>
                              <Badge variant="outline" className={diff.badge}>
                                {diff.label}
                              </Badge>
                              <span className="ml-auto whitespace-nowrap text-sm font-bold text-primary">
                                {q.marks} mark{q.marks === 1 ? "" : "s"}
                              </span>
                            </div>

                            <p
                              lang={usedLanguage ?? undefined}
                              className={cn(
                                "mt-2 line-clamp-3 text-sm font-medium leading-relaxed text-foreground",
                                usedLanguage === "ta" && "font-tamil"
                              )}
                            >
                              {text}
                            </p>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span>
                                {q.paper.paperName} · {q.paper.year} · {q.paper.term}
                              </span>
                              {q.images.length > 0 ? (
                                <span className="inline-flex items-center gap-1">
                                  <ImageIcon className="h-3.5 w-3.5" /> {q.images.length} image{q.images.length === 1 ? "" : "s"}
                                </span>
                              ) : null}
                            </div>

                            {q.topics.length > 0 || q.tags.length > 0 ? (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {q.topics.slice(0, 3).map(({ topic }) => (
                                  <Badge key={topic.id} variant="muted">
                                    {topic.nameEn}
                                  </Badge>
                                ))}
                                {q.topics.length > 3 ? (
                                  <span className="text-[11px] text-muted-foreground">+{q.topics.length - 3}</span>
                                ) : null}
                                {q.tags.slice(0, 4).map(({ tag }) => (
                                  <span key={tag} className="text-[11px] text-muted-foreground">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            ) : null}

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <Button type="button" variant="outline" size="sm" onClick={() => setPreviewQuestion(q)}>
                                <Eye /> Preview
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant={selected ? "secondary" : "default"}
                                onClick={() => toggleItem(q)}
                              >
                                {selected ? (
                                  <>
                                    <Check /> Added — remove
                                  </>
                                ) : (
                                  <>
                                    <Plus /> Add to paper
                                  </>
                                )}
                              </Button>
                              {selected ? <span className="ml-auto text-[11px] font-medium text-primary">In cart</span> : null}
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => goToPage(page - 1)}
                    disabled={page <= 1 || isRefreshing}
                  >
                    <ChevronLeft /> Previous
                  </Button>
                  <span className="text-sm font-medium text-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => goToPage(page + 1)}
                    disabled={page >= totalPages || isRefreshing}
                  >
                    Next <ChevronRight />
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Desktop cart */}
        <aside className="hidden xl:block">
          <div className="sticky top-20 h-[calc(100dvh-6.5rem)] overflow-hidden rounded-xl border bg-card shadow-card">
            <CartPanel onGenerate={() => void handleGenerate()} generating={createMutation.isPending} formError={formError} />
          </div>
        </aside>
      </div>

      {/* Mobile / tablet cart bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 px-4 py-3 shadow-[0_-10px_28px_-16px_rgba(15,23,42,0.35)] backdrop-blur-md safe-bottom xl:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              {items.length} question{items.length === 1 ? "" : "s"} selected
            </p>
            <p className="text-base font-bold text-foreground">
              {cartTotal} <span className="text-xs font-medium text-muted-foreground">marks</span>
            </p>
          </div>
          <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
            <SheetTrigger asChild>
              <Button type="button" size="lg" className="shrink-0">
                <ShoppingCart /> Review & generate
                {items.length > 0 ? (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[10px] font-bold">
                    {items.length}
                  </span>
                ) : null}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[92vw] max-w-md gap-0 p-0">
              <SheetTitle className="sr-only">Selected questions and generate options</SheetTitle>
              <CartPanel onGenerate={() => void handleGenerate()} generating={createMutation.isPending} formError={formError} />
            </SheetContent>
          </Sheet>
        </div>
      </div>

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
              <Button
                type="button"
                onClick={() => {
                  toggleItem(previewQuestion);
                }}
              >
                {selectedIds.has(previewQuestion.id) ? (
                  <>
                    <Check /> Remove from paper
                  </>
                ) : (
                  <>
                    <Plus /> Add to paper
                  </>
                )}
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => setPreviewQuestion(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
