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
    <article className="flex h-full flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <Link href={`/courses/${course.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-video bg-muted">
          {course.coverImageKey ? (
            <Image
              src={publicFilePath(course.coverImageKey)}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <Badge variant="secondary">{course.categoryName}</Badge>
          <h2 className="text-base font-medium text-balance">{course.title}</h2>
          <p className="text-sm text-muted-foreground">{course.teacherName}</p>
          <p className="text-sm text-muted-foreground">
            {lessonCountLabel(course.lessonCount)} · {formatEstimatedTime(course.totalMinutes)}
          </p>
          {course.certificateEnabled ? <Badge variant="outline">Certificate</Badge> : null}
        </div>
      </Link>
    </article>
  );
}
