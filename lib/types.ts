export type RoleValue = "ADMIN" | "TEACHER";
export type DifficultyValue = "EASY" | "MEDIUM" | "HARD";
export type ContentLanguageValue = "en" | "ta";
export type LanguageValue = "en" | "ta" | "both";
export type NumberingValue = "auto" | "preserve";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: RoleValue;
  createdAt: string;
  _count?: {
    papers?: number;
    questions?: number;
    generatedPapers?: number;
  };
}

export interface SubjectDTO {
  id: string;
  nameEn: string;
  nameTa: string | null;
  code: string;
  _count?: {
    topics?: number;
    papers?: number;
    generatedPapers?: number;
  };
}

export interface TopicDTO {
  id: string;
  subjectId: string;
  nameEn: string;
  nameTa: string | null;
  parentTopicId: string | null;
  subject?: { id: string; nameEn: string; nameTa: string | null; code: string };
  _count?: { questions?: number; children?: number };
  children?: TopicDTO[];
}

export interface QuestionTypeDTO {
  id: string;
  name: string;
  isMcq: boolean;
  createdBy: string | null;
  _count?: { questions: number };
}

export interface PaperDTO {
  id: string;
  subjectId: string;
  year: number;
  term: string;
  paperName: string;
  modelType: string | null;
  language: string | null;
  createdBy: string;
  createdAt: string;
  subject?: { id: string; nameEn: string; nameTa: string | null; code: string };
  creator?: { id: string; name: string; email: string };
  _count?: { questions: number };
}

export interface TranslationDTO {
  id?: string;
  language: string;
  questionText: string;
  explanation?: string | null;
}

export interface McqOptionTranslationDTO {
  id?: string;
  language: string;
  optionText: string;
}

export interface McqOptionDTO {
  id: string;
  label: string;
  isCorrect: boolean;
  order: number;
  translations: McqOptionTranslationDTO[];
}

export interface StructuredPartTranslationDTO {
  id?: string;
  language: string;
  partText: string;
}

export interface StructuredPartAnswerDTO {
  id?: string;
  language: string;
  answerText: string;
  marks?: number | null;
}

export interface StructuredPartDTO {
  id: string;
  partLabel: string;
  marks: number;
  order: number;
  translations: StructuredPartTranslationDTO[];
  answers: StructuredPartAnswerDTO[];
}

export interface QuestionImageDTO {
  id: string;
  imageUrl: string;
  caption: string | null;
  language: string | null;
  order: number;
}

export interface QuestionDTO {
  id: string;
  paperId: string;
  questionNo: string;
  questionTypeId: string;
  difficulty: DifficultyValue;
  marks: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  paper: PaperDTO;
  questionType: QuestionTypeDTO;
  translations: TranslationDTO[];
  mcqOptions: McqOptionDTO[];
  structuredParts: StructuredPartDTO[];
  topics: { topicId: string; topic: TopicDTO }[];
  tags: { tag: string }[];
  images: QuestionImageDTO[];
  creator?: { id: string; name: string; email?: string };
  _count?: { generatedPaperQuestions: number };
}

export interface SnapshotTranslation {
  questionText: string;
  explanation: string | null;
}

export interface SnapshotOption {
  label: string;
  isCorrect: boolean;
  order: number;
  text: { en: string | null; ta: string | null };
}

export interface SnapshotPart {
  partLabel: string;
  marks: number;
  order: number;
  text: { en: string | null; ta: string | null };
  answer: { en: string | null; ta: string | null };
}

export interface SnapshotImage {
  url: string;
  caption: string | null;
  language: string | null;
  order: number;
}

export interface QuestionSnapshot {
  questionId: string;
  questionNo: string;
  questionType: { id: string; name: string; isMcq: boolean };
  difficulty: DifficultyValue;
  marks: number;
  translations: {
    en: SnapshotTranslation | null;
    ta: SnapshotTranslation | null;
  };
  mcqOptions: SnapshotOption[];
  structuredParts: SnapshotPart[];
  images: SnapshotImage[];
  topics: { nameEn: string; nameTa: string | null }[];
  tags: string[];
}

export interface GeneratedPaperQuestionDTO {
  id: string;
  generatedPaperId: string;
  sectionId: string | null;
  questionId: string;
  orderNo: number;
  marksOverride: number | null;
  snapshotJson: QuestionSnapshot;
}

export interface GeneratedPaperSectionDTO {
  id: string;
  title: string;
  order: number;
  questions: GeneratedPaperQuestionDTO[];
}

export interface GeneratedPaperDTO {
  id: string;
  title: string;
  subjectId: string;
  createdBy: string;
  createdAt: string;
  totalMarks: number;
  durationMinutes: number | null;
  instructionsEn: string | null;
  instructionsTa: string | null;
  language: string;
  numberingMode: string;
  subject?: { id: string; nameEn: string; nameTa: string | null; code: string };
  creator?: { id: string; name: string; email: string };
  sections: GeneratedPaperSectionDTO[];
  questions: GeneratedPaperQuestionDTO[];
}

export interface GeneratedPaperListItemDTO {
  id: string;
  title: string;
  subjectId: string;
  createdBy: string;
  createdAt: string;
  totalMarks: number;
  durationMinutes: number | null;
  language: string;
  numberingMode: string;
  subject?: { id: string; nameEn: string; nameTa: string | null; code: string };
  creator?: { id: string; name: string; email: string };
  _count?: { questions: number; sections: number };
}

export interface PaginatedQuestions {
  items: QuestionDTO[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface QuestionFilters {
  subjectId?: string;
  yearFrom?: number;
  yearTo?: number;
  term?: string;
  questionTypeId?: string;
  topicId?: string;
  tag?: string;
  difficulty?: DifficultyValue;
  marksMin?: number;
  marksMax?: number;
  q?: string;
}

export interface BuilderMeta {
  title: string;
  subjectId: string;
  durationMinutes: string;
  instructionsEn: string;
  instructionsTa: string;
  language: LanguageValue;
  numberingMode: NumberingValue;
}

export interface BuilderSection {
  id: string;
  title: string;
}

export interface BuilderItem {
  question: QuestionDTO;
  marksOverride: number | null;
  sectionId: string;
}
