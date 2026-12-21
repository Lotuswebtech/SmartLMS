import Link from "next/link";
import { ArrowRight, Award, BookOpen, PlayCircle } from "lucide-react";
import { connection } from "next/server";
import { CourseCard } from "@/components/catalog/course-card";
import { Button } from "@/components/ui/button";
import { searchCatalog } from "@/lib/catalog/search";
import { db } from "@/lib/db";
import { HOME_COURSE_LIMIT } from "@/lib/domain/catalog";
import { getSettings } from "@/lib/settings";

export const instant = false;

export default async function HomePage() {
  await connection();
  const [{ courses }, categories, settings] = await Promise.all([
    searchCatalog({ sort: "newest", page: 1, pageSize: HOME_COURSE_LIMIT }),
    db.category.findMany({
      orderBy: { position: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    getSettings(),
  ]);

  return (
    <div className="flex w-full flex-col">
      <section className="relative overflow-hidden border-b border-border/60">
        <div
          aria-hidden
          className="hero-glow pointer-events-none absolute -right-24 top-0 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,oklch(0.78_0.12_70/0.35),transparent_70%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,transparent_40%,oklch(0.9_0.05_70/0.2)_100%)]"
        />
        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:py-24">
          <div className="flex max-w-xl flex-col gap-6">
            <p className="hero-animate text-sm font-medium tracking-[0.18em] text-primary uppercase">
              {settings.siteName}
            </p>
            <h1 className="hero-animate hero-animate-delay-1 font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Learn something meaningful — free
            </h1>
            <p className="hero-animate hero-animate-delay-2 max-w-lg text-base text-muted-foreground sm:text-lg">
              Structured courses with video, reading, quizzes, and a certificate when you finish. Built for learners of
              Hindu Heritage Foundation of America.
            </p>
            <div className="hero-animate hero-animate-delay-3 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gap-2">
                <Link href="/courses">
                  Browse courses
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/signup">Create free account</Link>
              </Button>
            </div>
          </div>

          <div className="hero-animate hero-animate-delay-2 relative min-h-[16rem] overflow-hidden rounded-2xl border border-border/70 bg-[linear-gradient(145deg,oklch(0.42_0.09_45),oklch(0.58_0.14_70)_45%,oklch(0.78_0.1_85))] shadow-[0_24px_60px_-28px_oklch(0.4_0.08_55/0.55)] sm:min-h-[20rem]">
            <div
              aria-hidden
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 20%, white 0 1px, transparent 1.5px), radial-gradient(circle at 80% 60%, white 0 1px, transparent 1.5px)",
                backgroundSize: "28px 28px, 36px 36px",
              }}
            />
            <div className="absolute inset-0 flex flex-col justify-end gap-3 p-6 text-white sm:p-8">
              <p className="text-xs font-medium tracking-[0.2em] uppercase opacity-80">Featured path</p>
              <p className="font-heading text-2xl font-semibold text-balance sm:text-3xl">Living Hindu Heritage</p>
              <p className="max-w-sm text-sm text-white/85">
                Stories, festivals, and light — watch, read, and earn a certificate.
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <PlayCircle className="size-3.5" aria-hidden />
                  Video lessons
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="size-3.5" aria-hidden />
                  Readings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="size-3.5" aria-hidden />
                  Certificate
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-14">
        {categories.length > 0 ? (
          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-2xl font-semibold tracking-tight">Categories</h2>
              <p className="text-sm text-muted-foreground">Browse by theme.</p>
            </div>
            <nav aria-label="Categories" className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <Button key={category.id} variant="outline" asChild className="rounded-full">
                  <Link href={`/courses/category/${category.slug}`}>{category.name}</Link>
                </Button>
              ))}
            </nav>
          </section>
        ) : null}

        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-2xl font-semibold tracking-tight">Newest courses</h2>
              <p className="text-sm text-muted-foreground">Published courses ready to enroll.</p>
            </div>
            <Button variant="ghost" asChild className="gap-1">
              <Link href="/courses">
                View all
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
          {courses.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/80 bg-card/50 px-6 py-10 text-center text-muted-foreground">
              Published courses will appear here.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <li key={course.id}>
                  <CourseCard course={course} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
