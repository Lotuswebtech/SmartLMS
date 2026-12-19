"use client";

import type { CategoryOption, CourseFields } from "@/components/teacher/course-types";
import { CourseDetailsForm } from "@/components/teacher/course-details-form";
import { createCourseAction } from "@/lib/teacher/course-actions";

export function NewCourseForm({ categories }: { categories: CategoryOption[] }) {
  const initial: CourseFields = {
    title: "",
    categoryId: categories[0]?.id ?? "",
    summary: "",
    description: "",
    learningOutcomes: [""],
    coverImageKey: "",
    certificateEnabled: true,
  };

  return (
    <CourseDetailsForm
      initial={initial}
      categories={categories}
      editable
      autosave={false}
      submitLabel="Create course"
      persist={async (fields) => {
        const result = await createCourseAction(fields);
        return result?.error;
      }}
    />
  );
}
