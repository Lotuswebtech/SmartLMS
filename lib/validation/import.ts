import { z } from "zod";
import { parseVideoUrl, type ParsedVideo } from "@/lib/domain/video";
import { validateUpload } from "@/lib/domain/uploads";

export type ImportIssue = {
  path: string;
  message: string;
};

export type ImportFile = {
  name: string;
  bytes: Uint8Array;
};

export type ImportLesson =
  | {
      type: "VIDEO";
      title: string;
      videoUrl: string;
      provider: ParsedVideo["provider"];
      estimatedMinutes: number;
    }
  | {
      type: "READING";
      title: string;
      bodyHtml: string;
      estimatedMinutes: number;
    }
  | {
      type: "PDF";
      title: string;
      pdfFileName: string;
      pdfDownloadable: boolean;
      estimatedMinutes: number;
    }
  | {
      type: "QUIZ";
      title: string;
      estimatedMinutes: number;
      quiz: {
        passMark: number;
        maxAttempts: number | null;
        shuffleQuestions: boolean;
        requiredForCertificate: boolean;
        questions: Array<{
          text: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      };
    };

export type ImportPlan = {
  title: string;
  categorySlug: string;
  summary: string;
  description: string;
  learningOutcomes: string[];
  certificateEnabled: boolean;
  coverFileName: string | null;
  modules: Array<{ title: string; lessons: ImportLesson[] }>;
};

export type ImportPreview = {
  title: string;
  category: string;
  moduleCount: number;
  lessonCount: number;
  questionCount: number;
  modules: Array<{ title: string; lessons: Array<{ title: string; type: ImportLesson["type"] }> }>;
};

const minutes = z.number().int().min(0).max(600).optional().default(0);

const questionSchema = z
  .object({
    text: z.string().trim().min(1, "Enter the question.").max(2000),
    options: z
      .array(z.string().trim().min(1, "Enter the option.").max(500))
      .min(2, "Add at least 2 options.")
      .max(6, "Use at most 6 options."),
    correctIndex: z.number().int(),
    explanation: z.string().trim().max(2000).optional().default(""),
  })
  .superRefine((question, ctx) => {
    if (question.correctIndex < 0 || question.correctIndex >= question.options.length) {
      ctx.addIssue({
        code: "custom",
        message: "correctIndex is out of range.",
        path: ["correctIndex"],
      });
    }
  });

const quizSchema = z.object({
  passMark: z.number().int().min(1).max(100).optional().default(70),
  maxAttempts: z.number().int().min(1).max(100).nullable().optional().default(null),
  shuffleQuestions: z.boolean().optional().default(false),
  requiredForCertificate: z.boolean().optional().default(true),
  questions: z.array(questionSchema).max(100, "A quiz can have at most 100 questions.").optional().default([]),
});

const lessonSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("VIDEO"),
    title: z.string().trim().min(1, "Enter a lesson title.").max(200),
    videoUrl: z
      .string()
      .trim()
      .max(2000)
      .superRefine((value, ctx) => {
        if (!value) {
          ctx.addIssue({ code: "custom", message: "Video URL missing." });
          return;
        }
        if (!parseVideoUrl(value)) {
          ctx.addIssue({ code: "custom", message: "Enter a YouTube, Vimeo, or .mp4 link." });
        }
      }),
    estimatedMinutes: minutes,
  }),
  z.object({
    type: z.literal("READING"),
    title: z.string().trim().min(1, "Enter a lesson title.").max(200),
    bodyHtml: z.string().max(200_000).optional().default(""),
    estimatedMinutes: minutes,
  }),
  z.object({
    type: z.literal("PDF"),
    title: z.string().trim().min(1, "Enter a lesson title.").max(200),
    pdfFile: z.string().trim().min(1, "PDF file name missing.").max(200),
    pdfDownloadable: z.boolean().optional().default(true),
    estimatedMinutes: minutes,
  }),
  z.object({
    type: z.literal("QUIZ"),
    title: z.string().trim().min(1, "Enter a lesson title.").max(200),
    estimatedMinutes: minutes,
    quiz: quizSchema,
  }),
]);

const moduleSchema = z.object({
  title: z.string().trim().min(1, "Enter a module title.").max(200),
  lessons: z.array(lessonSchema).max(50, "A module can have at most 50 lessons."),
});

export const courseImportSchema = z.object({
  version: z.literal(1),
  course: z.object({
    title: z.string().trim().min(1, "Enter a title.").max(200),
    category: z.string().trim().min(1, "Choose a category.").max(80),
    summary: z
      .string()
      .trim()
      .min(1, "Add a short summary.")
      .max(200, "The summary can be at most 200 characters."),
    description: z.string().max(100_000).optional().default(""),
    learningOutcomes: z
      .array(z.string().trim().min(1).max(200))
      .max(8, "Add up to 8 things students will learn.")
      .optional()
      .default([]),
    coverImage: z.string().trim().max(200).optional().default(""),
    certificateEnabled: z.boolean().optional().default(true),
  }),
  modules: z.array(moduleSchema).max(50, "A course can have at most 50 modules."),
});

export type CourseImport = z.output<typeof courseImportSchema>;

type PathPart = string | number;

function issuePath(path: PathPart[]): string {
  let out = "";
  for (const part of path) {
    out += typeof part === "number" ? `[${part}]` : out ? `.${part}` : part;
  }
  return out || "file";
}

function humanPrefix(path: PathPart[]): string {
  if (path[0] !== "modules" || typeof path[1] !== "number") {
    return "";
  }
  const parts = [`Module ${path[1] + 1}`];
  if (path[2] === "lessons" && typeof path[3] === "number") {
    parts.push(`Lesson ${path[3] + 1}`);
  }
  if (path[4] === "quiz" && path[5] === "questions" && typeof path[6] === "number") {
    parts.push(`Question ${path[6] + 1}`);
  }
  return parts.join(", ");
}

function clarify(path: PathPart[], message: string): string {
  if (!message.startsWith("Invalid input") && !message.startsWith("Invalid option") && message !== "Invalid discriminator value") {
    return message;
  }
  const last = path[path.length - 1];
  if (last === "version") return "version must be 1.";
  if (last === "type") return "Lesson type must be VIDEO, READING, PDF, or QUIZ.";
  if (last === "videoUrl") return "Video URL missing.";
  if (last === "pdfFile") return "PDF file name missing.";
  if (last === "title") return "Enter a title.";
  if (last === "category") return "Choose a category.";
  if (last === "summary") return "Add a short summary.";
  if (last === "quiz") return "Add the quiz settings and questions.";
  if (last === "questions") return "Add a list of questions.";
  if (last === "options") return "Add the answer options.";
  if (last === "correctIndex") return "correctIndex is out of range.";
  if (last === "text") return "Enter the question.";
  if (last === "modules") return "Add a modules list.";
  if (last === "lessons") return "Add a lessons list.";
  if (last === "course") return "Add the course details.";
  return "This value is not valid.";
}

function describe(path: PathPart[], message: string): ImportIssue {
  const clear = clarify(path, message);
  const where = humanPrefix(path);
  return {
    path: issuePath(path),
    message: where ? `${where}: ${clear}` : clear,
  };
}

function isSafeFileName(name: string): boolean {
  return name.length > 0 && name.length <= 200 && !name.includes("/") && !name.includes("\\") && !name.includes("..");
}

function fileMap(files: ImportFile[]): Map<string, ImportFile[]> {
  const map = new Map<string, ImportFile[]>();
  for (const file of files) {
    const name = file.name.split(/[/\\]/).pop()?.trim() ?? "";
    if (!name) continue;
    const list = map.get(name) ?? [];
    list.push(file);
    map.set(name, list);
  }
  return map;
}

function fileIssues(document: unknown, files: ImportFile[]): ImportIssue[] {
  const issues: ImportIssue[] = [];
  const uploaded = fileMap(files);
  for (const [name, copies] of uploaded) {
    if (copies.length > 1) {
      issues.push({ path: "files", message: `Two files are named '${name}'. Use each name once.` });
    }
  }

  if (!document || typeof document !== "object") {
    return issues;
  }
  const record = document as { course?: { coverImage?: unknown }; modules?: unknown };
  if (typeof record.course?.coverImage === "string" && record.course.coverImage.trim()) {
    issues.push(...checkFile("cover", record.course.coverImage.trim(), ["course", "coverImage"], uploaded));
  }
  if (!Array.isArray(record.modules)) {
    return issues;
  }
  record.modules.forEach((courseModule, moduleIndex) => {
    if (!courseModule || typeof courseModule !== "object" || !Array.isArray((courseModule as { lessons?: unknown }).lessons)) {
      return;
    }
    (courseModule as { lessons: unknown[] }).lessons.forEach((lesson, lessonIndex) => {
      if (!lesson || typeof lesson !== "object") return;
      const row = lesson as { type?: unknown; pdfFile?: unknown };
      if (row.type !== "PDF" || typeof row.pdfFile !== "string" || !row.pdfFile.trim()) return;
      issues.push(
        ...checkFile("pdf", row.pdfFile.trim(), ["modules", moduleIndex, "lessons", lessonIndex, "pdfFile"], uploaded),
      );
    });
  });
  return issues;
}

function checkFile(
  kind: "cover" | "pdf",
  name: string,
  path: PathPart[],
  uploaded: Map<string, ImportFile[]>,
): ImportIssue[] {
  const label = kind === "cover" ? "coverImage" : "pdfFile";
  if (!isSafeFileName(name)) {
    return [describe(path, `${label} '${name}' must be a file name, not a folder path.`)];
  }
  const file = uploaded.get(name)?.[0];
  if (!file) {
    return [describe(path, `${label} '${name}' was not uploaded.`)];
  }
  const decision = validateUpload(kind, file.bytes);
  if (!decision.ok) {
    return [describe(path, `${label} '${name}': ${decision.error}`)];
  }
  return [];
}

function categoryIssue(document: unknown, categorySlugs: string[]): ImportIssue | null {
  if (!document || typeof document !== "object") return null;
  const category = (document as { course?: { category?: unknown } }).course?.category;
  if (typeof category !== "string" || !category.trim()) return null;
  if (categorySlugs.includes(category.trim())) return null;
  return { path: "course.category", message: `Unknown category '${category.trim()}'.` };
}

function toPlan(data: CourseImport): ImportPlan {
  return {
    title: data.course.title,
    categorySlug: data.course.category,
    summary: data.course.summary,
    description: data.course.description,
    learningOutcomes: data.course.learningOutcomes,
    certificateEnabled: data.course.certificateEnabled,
    coverFileName: data.course.coverImage || null,
    modules: data.modules.map((courseModule) => ({
      title: courseModule.title,
      lessons: courseModule.lessons.map((lesson): ImportLesson => {
        if (lesson.type === "VIDEO") {
          const video = parseVideoUrl(lesson.videoUrl);
          if (!video) {
            throw new Error("Video URL was accepted without a provider.");
          }
          return {
            type: "VIDEO",
            title: lesson.title,
            videoUrl: lesson.videoUrl.trim(),
            provider: video.provider,
            estimatedMinutes: lesson.estimatedMinutes,
          };
        }
        if (lesson.type === "READING") {
          return {
            type: "READING",
            title: lesson.title,
            bodyHtml: lesson.bodyHtml,
            estimatedMinutes: lesson.estimatedMinutes,
          };
        }
        if (lesson.type === "PDF") {
          return {
            type: "PDF",
            title: lesson.title,
            pdfFileName: lesson.pdfFile,
            pdfDownloadable: lesson.pdfDownloadable,
            estimatedMinutes: lesson.estimatedMinutes,
          };
        }
        return {
          type: "QUIZ",
          title: lesson.title,
          estimatedMinutes: lesson.estimatedMinutes,
          quiz: lesson.quiz,
        };
      }),
    })),
  };
}

export function previewFromPlan(plan: ImportPlan): ImportPreview {
  return {
    title: plan.title,
    category: plan.categorySlug,
    moduleCount: plan.modules.length,
    lessonCount: plan.modules.reduce((sum, courseModule) => sum + courseModule.lessons.length, 0),
    questionCount: plan.modules.reduce(
      (sum, courseModule) =>
        sum +
        courseModule.lessons.reduce((lessonSum, lesson) => lessonSum + (lesson.type === "QUIZ" ? lesson.quiz.questions.length : 0), 0),
      0,
    ),
    modules: plan.modules.map((courseModule) => ({
      title: courseModule.title,
      lessons: courseModule.lessons.map((lesson) => ({ title: lesson.title, type: lesson.type })),
    })),
  };
}

export function inspectCourseImport(
  document: unknown,
  context: { categorySlugs: string[]; files: ImportFile[] },
): { ok: true; plan: ImportPlan; preview: ImportPreview } | { ok: false; errors: ImportIssue[] } {
  const parsed = courseImportSchema.safeParse(document);
  const schemaIssues = parsed.success
    ? []
    : parsed.error.issues.map((issue) => {
        const path = issue.path.filter((part): part is PathPart => typeof part === "string" || typeof part === "number");
        return describe(path, issue.message);
      });
  const extra = [...fileIssues(document, context.files)];
  const category = categoryIssue(document, context.categorySlugs);
  if (category) extra.push(category);

  const errors = dedupe([...schemaIssues, ...extra]);
  if (!parsed.success || errors.length > 0) {
    return { ok: false, errors };
  }
  const plan = toPlan(parsed.data);
  return { ok: true, plan, preview: previewFromPlan(plan) };
}

function dedupe(issues: ImportIssue[]): ImportIssue[] {
  const seen = new Set<string>();
  const unique: ImportIssue[] = [];
  for (const issue of issues) {
    const key = `${issue.path}\u0000${issue.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(issue);
  }
  return unique;
}
