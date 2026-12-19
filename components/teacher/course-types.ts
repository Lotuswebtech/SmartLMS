import type { CourseStatusName } from "@/lib/domain/course-status";

export type LessonTypeName = "VIDEO" | "READING" | "PDF" | "QUIZ";

export type CourseFields = {
  title: string;
  categoryId: string;
  summary: string;
  description: string;
  learningOutcomes: string[];
  coverImageKey: string;
  certificateEnabled: boolean;
};

export type QuizOptionDraft = { id: string; text: string };

export type QuizQuestionDraft = {
  id: string;
  text: string;
  options: QuizOptionDraft[];
  correctOptionId: string;
  explanation: string;
  isDraft: boolean;
  pendingRemoval: boolean;
};

export type QuizDraft = {
  id: string;
  passMark: number;
  maxAttempts: number | null;
  shuffleQuestions: boolean;
  requiredForCertificate: boolean;
  attemptCount: number;
  questions: QuizQuestionDraft[];
};

export type EnrollmentOption = { id: string; studentName: string };

export function emptyQuiz(id: string): QuizDraft {
  return {
    id,
    passMark: 70,
    maxAttempts: null,
    shuffleQuestions: false,
    requiredForCertificate: true,
    attemptCount: 0,
    questions: [],
  };
}

export type LessonDraft = {
  id: string;
  title: string;
  type: LessonTypeName;
  videoUrl: string;
  estimatedMinutes: number;
  bodyHtml: string;
  pdfKey: string;
  pdfDownloadable: boolean;
  questionCount: number;
  progressCount: number;
  isDraft: boolean;
  pendingRemoval: boolean;
  quiz: QuizDraft | null;
};

export type ModuleDraft = {
  id: string;
  title: string;
  lessons: LessonDraft[];
  progressCount: number;
  isDraft: boolean;
  pendingRemoval: boolean;
};

export type BuilderCourse = CourseFields & {
  id: string;
  slug: string;
  status: CourseStatusName;
  reviewComment: string;
};

export type CategoryOption = { id: string; name: string };

export const lessonTypeLabel: Record<LessonTypeName, string> = {
  VIDEO: "Video",
  READING: "Reading",
  PDF: "PDF",
  QUIZ: "Quiz",
};

export function newLesson(id: string, type: LessonTypeName): LessonDraft {
  const title = {
    VIDEO: "New video",
    READING: "New reading",
    PDF: "New PDF",
    QUIZ: "New quiz",
  }[type];
  return {
    id,
    title,
    type,
    videoUrl: "",
    estimatedMinutes: 0,
    bodyHtml: "",
    pdfKey: "",
    pdfDownloadable: true,
    questionCount: 0,
    progressCount: 0,
    isDraft: false,
    pendingRemoval: false,
    quiz: null,
  };
}
