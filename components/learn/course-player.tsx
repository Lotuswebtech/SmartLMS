"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, FileText, Film, ListChecks, type LucideIcon } from "lucide-react";
import { CertificateDialog } from "@/components/learn/certificate-dialog";
import { QuizTaker, type SafeQuizQuestion } from "@/components/quiz/quiz-taker";
import { ReadingLesson } from "@/components/learn/reading-lesson";
import { VideoLesson } from "@/components/learn/video-lesson";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { ParsedVideo } from "@/lib/domain/video";
import type { LessonActivityResult } from "@/lib/services/onLessonActivity";
import { completeLessonAction, markLessonOpenedAction } from "@/lib/learning/actions";
import type { QuizTakeResult } from "@/lib/quiz/actions";

const lessonIcons: Record<"VIDEO" | "READING" | "PDF" | "QUIZ", LucideIcon> = {
  VIDEO: Film,
  READING: BookOpen,
  PDF: FileText,
  QUIZ: ListChecks,
};

const lessonTypeLabel = { VIDEO: "Video", READING: "Reading", PDF: "PDF", QUIZ: "Quiz" } as const;

export type PlayerLesson = {
  id: string;
  title: string;
  type: keyof typeof lessonIcons;
  estimatedMinutes: number;
  completed: boolean;
  requiredForCertificate: boolean;
};

export type PlayerModule = { id: string; title: string; lessons: PlayerLesson[] };

export type PlayerQuiz = {
  questions: SafeQuizQuestion[];
  passMark: number;
  attemptsRemaining: number | null;
  bestScorePercent: number | null;
  recorded: boolean;
};

export function CoursePlayer({
  courseTitle,
  slug,
  lessonId,
  lessonTitle,
  modules,
  progressPercent,
  preview,
  previous,
  next,
  video,
  startSeconds,
  readingHtml,
  pdfUrl,
  pdfDownloadable,
  quiz,
  certificateEnabled,
  missingQuizzes,
}: {
  courseTitle: string;
  slug: string;
  lessonId: string;
  lessonTitle: string;
  modules: PlayerModule[];
  progressPercent: number;
  preview: boolean;
  previous: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
  video: ParsedVideo | null;
  startSeconds: number;
  readingHtml: string | null;
  pdfUrl: string | null;
  pdfDownloadable: boolean;
  quiz: PlayerQuiz | null;
  certificateEnabled: boolean;
  missingQuizzes: { lessonId: string; title: string }[];
}) {
  const router = useRouter();
  const lesson = modules.flatMap((module) => module.lessons).find((item) => item.id === lessonId);
  const [completed, setCompleted] = useState(() => new Set(modules.flatMap((module) => module.lessons).filter((item) => item.completed).map((item) => item.id)));
  const [progress, setProgress] = useState(progressPercent);
  const [missing, setMissing] = useState(missingQuizzes);
  const [awardCode, setAwardCode] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [videoNextHint, setVideoNextHint] = useState(false);
  const [hintLessonId, setHintLessonId] = useState(lessonId);
  if (hintLessonId !== lessonId) {
    setHintLessonId(lessonId);
    setVideoNextHint(false);
  }

  useEffect(() => {
    document.getElementById("lesson-title")?.focus();
    if (!preview) {
      void markLessonOpenedAction({ lessonId });
    }
  }, [lessonId, preview]);

  const markComplete = useCallback(async () => {
    if (preview) {
      return true;
    }
    setCompleted((current) => new Set(current).add(lessonId));
    setVideoNextHint(false);
    const result = await completeLessonAction({ lessonId });
    if (!result.recorded) {
      setCompleted((current) => {
        const nextIds = new Set(current);
        nextIds.delete(lessonId);
        return nextIds;
      });
      return true;
    }
    setProgress(result.progressPercent);
    setMissing(result.missingQuizzes ?? []);
    if (result.certificateJustIssued && result.certificateCode) {
      setAwardCode(result.certificateCode);
      return false;
    }
    return true;
  }, [lessonId, preview]);

  function applyQuiz(result: QuizTakeResult) {
    const activity: LessonActivityResult | undefined = result.activity;
    if (!activity) {
      return;
    }
    setProgress(activity.progressPercent);
    setMissing(activity.missingQuizzes);
    const counts = result.passed || !lesson?.requiredForCertificate;
    if (result.recorded && counts) {
      setCompleted((current) => new Set(current).add(lessonId));
    }
  }

  function href(id: string) {
    return preview ? `/learn/${slug}/${id}?preview=1` : `/learn/${slug}/${id}`;
  }

  function hideSidebar() {
    setSidebarOpen(false);
  }

  function showSidebar() {
    setSidebarOpen(true);
  }

  async function goNext() {
    if (!next) {
      return;
    }
    if (!preview && lesson?.type === "VIDEO" && !completed.has(lessonId)) {
      setVideoNextHint(true);
      return;
    }
    if (!preview && lesson && (lesson.type === "READING" || lesson.type === "PDF") && !completed.has(lessonId)) {
      const proceed = await markComplete();
      if (!proceed) {
        return;
      }
    }
    router.push(href(next.id));
  }

  const nav = (
    <LessonNav
      modules={modules}
      currentId={lessonId}
      completed={completed}
      hrefFor={href}
      onNavigate={() => setMenuOpen(false)}
    />
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:flex-row md:items-start">
      {sidebarOpen ? (
        <aside className="hidden w-[280px] shrink-0 md:sticky md:top-4 md:flex md:max-h-[calc(100vh-2rem)] md:flex-col md:gap-3 md:overflow-y-auto">
          <SidebarProgress title={courseTitle} progress={progress} />
          <Button type="button" variant="outline" size="sm" onClick={hideSidebar}>
            Hide sidebar
          </Button>
          {nav}
        </aside>
      ) : (
        <Button type="button" variant="outline" size="sm" className="hidden w-fit md:inline-flex" onClick={showSidebar}>
          Show sidebar
        </Button>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-center gap-2 md:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button type="button" variant="outline">
                Course menu
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] max-w-[85vw] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{courseTitle}</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4 pb-4">
                <SidebarProgress title={courseTitle} progress={progress} />
                {nav}
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {preview ? <p className="text-sm font-medium">Preview. Progress is not recorded.</p> : null}
        {certificateEnabled
          ? missing.map((quizItem) => (
              <p key={quizItem.lessonId} className="text-sm">
                <Link className="underline" href={href(quizItem.lessonId)}>
                  Pass {quizItem.title} to get your certificate
                </Link>
              </p>
            ))
          : null}
        {videoNextHint ? (
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200" role="status">
            Keep watching this video until it reaches about 90% — then Next will unlock. Skipping ahead does not count.
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">{courseTitle}</p>
        <h1 id="lesson-title" tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">
          {lessonTitle}
        </h1>

        {lesson?.type === "VIDEO" ? (
          video ? (
            <VideoLesson
              key={lessonId}
              lessonId={lessonId}
              title={lessonTitle}
              video={video}
              startSeconds={startSeconds}
              recordProgress={!preview}
              onComplete={markComplete}
            />
          ) : (
            <p>No video yet.</p>
          )
        ) : null}
        {lesson?.type === "READING" ? <ReadingLesson html={readingHtml ?? ""} onReachEnd={markComplete} /> : null}
        {lesson?.type === "PDF" ? <PdfLesson title={lessonTitle} url={pdfUrl} downloadable={pdfDownloadable} /> : null}
        {lesson?.type === "QUIZ" ? (
          quiz && quiz.questions.length > 0 ? (
            <QuizTaker
              lessonId={lessonId}
              questions={quiz.questions}
              passMark={quiz.passMark}
              attemptsRemaining={quiz.attemptsRemaining}
              bestScorePercent={quiz.bestScorePercent}
              recorded={quiz.recorded}
              onRecorded={applyQuiz}
            />
          ) : (
            <p>This quiz has no questions yet.</p>
          )
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          {previous ? (
            <Button variant="outline" asChild>
              <Link href={href(previous.id)}>Previous</Link>
            </Button>
          ) : (
            <span />
          )}
          {next ? (
            <Button type="button" onClick={() => void goNext()}>
              Next
            </Button>
          ) : null}
        </div>
      </div>
      <CertificateDialog open={awardCode != null} code={awardCode} onOpenChange={(open) => { if (!open) setAwardCode(null); }} />
    </div>
  );
}

function SidebarProgress({ title, progress }: { title: string; progress: number }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{title}</p>
      <Progress value={progress} aria-label={`${title} progress`} />
      <p className="text-sm text-muted-foreground">{progress}%</p>
    </div>
  );
}

function LessonNav({
  modules,
  currentId,
  completed,
  hrefFor,
  onNavigate,
}: {
  modules: PlayerModule[];
  currentId: string;
  completed: Set<string>;
  hrefFor: (id: string) => string;
  onNavigate: () => void;
}) {
  const openedCurrent = useRef(false);
  return (
    <nav aria-label="Lessons" className="flex flex-col gap-3">
      {modules.map((module) => (
        <details
          key={module.id}
          className="flex flex-col gap-1"
          ref={(node) => {
            if (!openedCurrent.current && node && module.lessons.some((item) => item.id === currentId)) {
              node.open = true;
              openedCurrent.current = true;
            }
          }}
        >
          <summary className="cursor-pointer text-sm font-medium">{module.title}</summary>
          <ul className="mt-2 flex flex-col gap-1">
            {module.lessons.map((item) => {
              const Icon = lessonIcons[item.type];
              const current = item.id === currentId;
              return (
                <li key={item.id}>
                  <Link
                    href={hrefFor(item.id)}
                    aria-current={current ? "page" : undefined}
                    onClick={onNavigate}
                    className={`flex items-start gap-2 rounded-md px-2 py-1.5 text-sm ${current ? "bg-muted font-medium" : ""}`}
                  >
                    <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
                    <span className="sr-only">{lessonTypeLabel[item.type]}</span>
                    <span className="min-w-0 flex-1">
                      {item.title}
                      <span className="mt-0.5 block text-xs text-muted-foreground">{item.estimatedMinutes} min</span>
                    </span>
                    {completed.has(item.id) ? (
                      <span className="shrink-0">
                        <Check aria-hidden className="size-4" />
                        <span className="sr-only">Completed</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </nav>
  );
}

function PdfLesson({ title, url, downloadable }: { title: string; url: string | null; downloadable: boolean }) {
  if (!url) {
    return <p>No PDF yet.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <object data={url} type="application/pdf" className="h-[70vh] w-full rounded-lg border">
        <a className="underline" href={url}>
          Open PDF
        </a>
      </object>
      <a className="text-sm underline" href={url}>
        Open PDF
      </a>
      {downloadable ? (
        <a className="text-sm underline" href={url} download>
          Download
        </a>
      ) : null}
      <span className="sr-only">{title}</span>
    </div>
  );
}
