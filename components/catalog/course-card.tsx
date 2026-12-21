import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatEstimatedTime, lessonCountLabel } from "@/lib/domain/catalog";
import { publicFilePath } from "@/lib/storage/paths";

export function CourseCard({
  course,
}: {
  course: {
    title: string;
    slug: string;
    categoryName: string;
    teacherName: string;
    lessonCount: number;
    totalMinutes: number;
    certificateEnabled: boolean;
    coverImageKey: string | null;
  };
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card/90 shadow-[0_1px_0_oklch(0.4_0.02_55/0.04)] ring-1 ring-foreground/8 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_oklch(0.4_0.08_55/0.45)] hover:ring-primary/25">
      <Link href={`/courses/${course.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-video overflow-hidden bg-muted">
          {course.coverImageKey ? (
            <Image
              src={publicFilePath(course.coverImageKey)}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(145deg,oklch(0.42_0.09_45),oklch(0.58_0.14_70)_50%,oklch(0.78_0.1_85))]"
            >
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 18% 22%, white 0 1px, transparent 1.5px), radial-gradient(circle at 78% 68%, white 0 1px, transparent 1.5px)",
                  backgroundSize: "22px 22px, 30px 30px",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="line-clamp-2 font-heading text-lg font-semibold text-white drop-shadow-sm">
                  {course.title}
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <Badge variant="secondary" className="w-fit">
            {course.categoryName}
          </Badge>
          <h2 className="font-heading text-lg leading-snug font-semibold text-balance transition group-hover:text-primary">
            {course.title}
          </h2>
          <p className="text-sm text-muted-foreground">{course.teacherName}</p>
          <p className="mt-auto pt-1 text-sm text-muted-foreground">
            {lessonCountLabel(course.lessonCount)} · {formatEstimatedTime(course.totalMinutes)}
          </p>
          {course.certificateEnabled ? (
            <Badge variant="outline" className="w-fit">
              Certificate
            </Badge>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
