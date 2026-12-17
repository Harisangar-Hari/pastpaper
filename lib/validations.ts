import { z } from "zod";

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export const LANGUAGES = ["en", "ta", "both"] as const;
export const CONTENT_LANGUAGES = ["en", "ta"] as const;
export const NUMBERING_MODES = ["auto", "preserve"] as const;
export const ROLES = ["ADMIN", "TEACHER"] as const;

export type LanguageOption = (typeof LANGUAGES)[number];
export type ContentLanguage = (typeof CONTENT_LANGUAGES)[number];
export type NumberingMode = (typeof NUMBERING_MODES)[number];

const trimmed = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer`);

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const subjectInputSchema = z.object({
  nameEn: trimmed(120).min(1, "English name is required"),
  nameTa: trimmed(120).optional().nullable(),
  code: trimmed(20).min(1, "Code is required").regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, hyphen or underscore"),
});
export type SubjectInput = z.infer<typeof subjectInputSchema>;

export const topicInputSchema = z.object({
  subjectId: z.string().min(1, "Subject is required"),
  nameEn: trimmed(120).min(1, "English name is required"),
  nameTa: trimmed(120).optional().nullable(),
  parentTopicId: z.string().optional().nullable(),
});
export type TopicInput = z.infer<typeof topicInputSchema>;

export const questionTypeInputSchema = z.object({
  name: trimmed(60).min(2, "Name must be at least 2 characters"),
  isMcq: z.boolean().default(false),
});
export type QuestionTypeInput = z.infer<typeof questionTypeInputSchema>;

export const paperInputSchema = z.object({
  subjectId: z.string().min(1, "Subject is required"),
  year: z.coerce
    .number({ error: "Enter a valid year" })
    .int("Year must be a whole number")
    .min(1990, "Year must be 1990 or later")
    .max(2100, "Year must be 2100 or earlier"),
  term: trimmed(40).min(1, "Term is required"),
  paperName: trimmed(160).min(1, "Paper name is required"),
  modelType: trimmed(40).optional().nullable(),
  language: trimmed(40).optional().nullable(),
});
export type PaperInput = z.infer<typeof paperInputSchema>;

export const userCreateSchema = z.object({
  name: trimmed(100).min(2, "Name must be at least 2 characters"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  role: z.enum(ROLES),
});
export const userUpdateSchema = z.object({
  name: trimmed(100).min(2, "Name must be at least 2 characters").optional(),
  email: z.string().trim().email("Enter a valid email address").optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(200).optional().or(z.literal("")),
  role: z.enum(ROLES).optional(),
});

export const imageInputSchema = z.object({
  url: z.string().min(1).max(1000),
  caption: trimmed(300).optional().nullable(),
  language: z.enum(CONTENT_LANGUAGES).optional().nullable(),
  order: z.coerce.number().int().min(0).default(0),
});

export const mcqOptionInputSchema = z.object({
  label: trimmed(4).min(1, "Label is required"),
  isCorrect: z.boolean(),
  textEn: trimmed(3000).optional().default(""),
  textTa: trimmed(3000).optional().default(""),
});

export const structuredPartInputSchema = z.object({
  partLabel: trimmed(4).min(1, "Part label is required"),
  marks: z.coerce
    .number({ error: "Enter marks" })
    .int("Marks must be a whole number")
    .min(1, "At least 1 mark")
    .max(200, "Too many marks"),
  textEn: trimmed(8000).optional().default(""),
  textTa: trimmed(8000).optional().default(""),
  answerEn: trimmed(12000).optional().default(""),
  answerTa: trimmed(12000).optional().default(""),
});

export const questionInputSchema = z.object({
  paperId: z.string().min(1, "Paper context is required"),
  questionNo: trimmed(20).min(1, "Question number is required"),
  questionTypeId: z.string().min(1, "Question type is required"),
  difficulty: z.enum(DIFFICULTIES),
  marks: z.coerce.number().int().min(1).max(500).optional().nullable(),
  textEn: trimmed(12000).optional().default(""),
  textTa: trimmed(12000).optional().default(""),
  explanationEn: trimmed(8000).optional().default(""),
  explanationTa: trimmed(8000).optional().default(""),
  options: z.array(mcqOptionInputSchema).max(12).optional().default([]),
  parts: z.array(structuredPartInputSchema).max(40).optional().default([]),
  topicIds: z.array(z.string().min(1)).max(40).optional().default([]),
  tags: z.array(trimmed(40).min(1)).max(40).optional().default([]),
  images: z.array(imageInputSchema).max(12).optional().default([]),
});
export type QuestionInput = z.infer<typeof questionInputSchema>;

export const questionFormSchema = z.object({
  questionNo: trimmed(20).min(1, "Question number is required"),
  questionTypeId: z.string().min(1, "Question type is required"),
  difficulty: z.enum(DIFFICULTIES),
  marks: z.coerce.number().int().min(1, "At least 1 mark").max(500).optional(),
  textEn: trimmed(12000).optional().default(""),
  textTa: trimmed(12000).optional().default(""),
  explanationEn: trimmed(8000).optional().default(""),
  explanationTa: trimmed(8000).optional().default(""),
  options: z.array(mcqOptionInputSchema).max(12).optional().default([]),
  parts: z.array(structuredPartInputSchema).max(40).optional().default([]),
  topicIds: z.array(z.string()).max(40).optional().default([]),
  tags: z.array(z.string()).max(40).optional().default([]),
  images: z.array(imageInputSchema).max(12).optional().default([]),
});
export type QuestionFormInput = z.infer<typeof questionFormSchema>;

export const generatedQuestionInputSchema = z.object({
  questionId: z.string().min(1),
  marksOverride: z.coerce.number().int().min(1, "At least 1 mark").max(500).optional().nullable(),
});
export const generatedSectionInputSchema = z.object({
  title: trimmed(160).min(1, "Section title is required"),
  questions: z.array(generatedQuestionInputSchema).min(1, "A section needs at least one question"),
});
export const generatedPaperInputSchema = z.object({
  title: trimmed(200).min(2, "Title must be at least 2 characters"),
  subjectId: z.string().min(1, "Subject is required"),
  durationMinutes: z.coerce.number().int().min(1).max(1000).optional().nullable(),
  instructionsEn: trimmed(5000).optional().nullable(),
  instructionsTa: trimmed(5000).optional().nullable(),
  language: z.enum(LANGUAGES).default("both"),
  numberingMode: z.enum(NUMBERING_MODES).default("auto"),
  sections: z.array(generatedSectionInputSchema).min(1, "Add at least one section"),
});
export type GeneratedPaperInput = z.infer<typeof generatedPaperInputSchema>;

export const questionListQuerySchema = z.object({
  subjectId: z.string().optional(),
  paperId: z.string().optional(),
  yearFrom: z.coerce.number().int().min(1990).max(2100).optional(),
  yearTo: z.coerce.number().int().min(1990).max(2100).optional(),
  term: z.string().optional(),
  questionTypeId: z.string().optional(),
  topicId: z.string().optional(),
  tag: z.string().optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  marksMin: z.coerce.number().int().min(0).optional(),
  marksMax: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
export type QuestionListQuery = z.infer<typeof questionListQuerySchema>;
