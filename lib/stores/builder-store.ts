"use client";

import { create } from "zustand";
import type {
  BuilderItem,
  BuilderMeta,
  BuilderSection,
  LanguageValue,
  NumberingValue,
  QuestionDTO,
} from "@/lib/types";

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `sec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sectionTitle(index: number): string {
  if (index < 26) return `Section ${String.fromCharCode(65 + index)}`;
  return `Section ${index + 1}`;
}

export function defaultMeta(subjectId = ""): BuilderMeta {
  return {
    title: "",
    subjectId,
    durationMinutes: "120",
    instructionsEn: "",
    instructionsTa: "",
    language: "both",
    numberingMode: "auto",
  };
}

function initialSections(): BuilderSection[] {
  return [{ id: "initial-section", title: "Section A" }];
}

interface BuilderState {
  meta: BuilderMeta;
  sections: BuilderSection[];
  items: BuilderItem[];
  setMeta: (patch: Partial<BuilderMeta>) => void;
  setSubject: (subjectId: string) => void;
  addItem: (question: QuestionDTO, sectionId?: string) => void;
  removeItem: (questionId: string) => void;
  toggleItem: (question: QuestionDTO) => void;
  setMarksOverride: (questionId: string, marksOverride: number | null) => void;
  setItemSection: (questionId: string, sectionId: string) => void;
  reorderItems: (activeId: string, overId: string) => void;
  addSection: () => string;
  renameSection: (sectionId: string, title: string) => void;
  removeSection: (sectionId: string) => void;
  reset: (subjectId?: string) => void;
}

export const useBuilderStore = create<BuilderState>((set, get) => ({
  meta: defaultMeta(),
  sections: initialSections(),
  items: [],

  setMeta: (patch) => set((state) => ({ meta: { ...state.meta, ...patch } })),

  // Changing the subject clears the cart and sections: questions belong to one subject.
  setSubject: (subjectId) =>
    set((state) => ({
      meta: { ...state.meta, subjectId },
      items: [],
      sections: [{ id: makeId(), title: "Section A" }],
    })),

  addItem: (question, sectionId) =>
    set((state) => {
      if (state.items.some((item) => item.question.id === question.id)) return state;
      const targetSection = sectionId ?? state.sections[0]?.id ?? "";
      return {
        items: [...state.items, { question, marksOverride: null, sectionId: targetSection }],
      };
    }),

  removeItem: (questionId) =>
    set((state) => ({ items: state.items.filter((item) => item.question.id !== questionId) })),

  toggleItem: (question) => {
    const state = get();
    if (state.items.some((item) => item.question.id === question.id)) {
      state.removeItem(question.id);
    } else {
      state.addItem(question);
    }
  },

  setMarksOverride: (questionId, marksOverride) =>
    set((state) => ({
      items: state.items.map((item) => (item.question.id === questionId ? { ...item, marksOverride } : item)),
    })),

  setItemSection: (questionId, sectionId) =>
    set((state) => ({
      items: state.items.map((item) => (item.question.id === questionId ? { ...item, sectionId } : item)),
    })),

  reorderItems: (activeId, overId) =>
    set((state) => {
      const from = state.items.findIndex((item) => item.question.id === activeId);
      const to = state.items.findIndex((item) => item.question.id === overId);
      if (from < 0 || to < 0 || from === to) return state;
      const next = [...state.items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { items: next };
    }),

  addSection: () => {
    const id = makeId();
    set((state) => {
      const title = sectionTitle(state.sections.length);
      const used = new Set(state.sections.map((section) => section.title));
      let candidate = title;
      let suffix = 2;
      while (used.has(candidate)) candidate = `${title} (${suffix++})`;
      return { sections: [...state.sections, { id, title: candidate }] };
    });
    return id;
  },

  renameSection: (sectionId, title) =>
    set((state) => ({
      sections: state.sections.map((section) => (section.id === sectionId ? { ...section, title } : section)),
    })),

  removeSection: (sectionId) =>
    set((state) => {
      if (state.sections.length <= 1) return state;
      const fallback = state.sections.find((section) => section.id !== sectionId);
      if (!fallback) return state;
      return {
        sections: state.sections.filter((section) => section.id !== sectionId),
        items: state.items.map((item) =>
          item.sectionId === sectionId ? { ...item, sectionId: fallback.id } : item
        ),
      };
    }),

  reset: (subjectId = "") =>
    set({
      meta: defaultMeta(subjectId),
      sections: [{ id: makeId(), title: "Section A" }],
      items: [],
    }),
}));

export function effectiveItemMarks(item: BuilderItem): number {
  return item.marksOverride ?? item.question.marks;
}

export type BuilderLanguage = LanguageValue;
export type BuilderNumbering = NumberingValue;
