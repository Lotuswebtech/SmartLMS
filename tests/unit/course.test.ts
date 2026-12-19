import { describe, expect, it } from "vitest";
import { missingSubmitRequirements } from "@/lib/domain/course-readiness";
import { canEditCourse, canTransition, shouldRecordLearningActivity } from "@/lib/domain/course-status";
import { parseVideoUrl, videoEmbedSrc } from "@/lib/domain/video";

describe("video urls", () => {
  it("parses YouTube, Vimeo, and mp4 addresses", () => {
    expect(parseVideoUrl("https://www.youtube.com/watch?v=M7lc1UVf-VE")).toEqual({
      provider: "YOUTUBE",
      id: "M7lc1UVf-VE",
    });
    expect(parseVideoUrl("https://youtu.be/M7lc1UVf-VE")).toEqual({
      provider: "YOUTUBE",
      id: "M7lc1UVf-VE",
    });
    expect(parseVideoUrl("https://www.youtube.com/embed/M7lc1UVf-VE")).toEqual({
      provider: "YOUTUBE",
      id: "M7lc1UVf-VE",
    });
    expect(parseVideoUrl("https://vimeo.com/76979871")).toEqual({ provider: "VIMEO", id: "76979871" });
    expect(parseVideoUrl("https://player.vimeo.com/video/76979871")).toEqual({
      provider: "VIMEO",
      id: "76979871",
    });
    expect(parseVideoUrl("https://cdn.example.com/lesson.mp4")).toEqual({
      provider: "MP4",
      url: "https://cdn.example.com/lesson.mp4",
    });
  });

  it("rejects an address that is not a supported video", () => {
    expect(parseVideoUrl("https://example.com/notes")).toBeNull();
    expect(parseVideoUrl("not a url")).toBeNull();
  });

  it("builds an embed address for hosted videos", () => {
    expect(videoEmbedSrc({ provider: "YOUTUBE", id: "M7lc1UVf-VE" })).toBe(
      "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?cc_load_policy=1&rel=0",
    );
    expect(videoEmbedSrc({ provider: "MP4", url: "https://cdn.example.com/lesson.mp4" })).toBeNull();
  });
});

describe("course status", () => {
  it("lets a teacher submit and resubmit, and keeps publishing with admins", () => {
    expect(canTransition("DRAFT", "IN_REVIEW", "TEACHER")).toBe(true);
    expect(canTransition("CHANGES_REQUESTED", "IN_REVIEW", "TEACHER")).toBe(true);
    expect(canTransition("IN_REVIEW", "PUBLISHED", "TEACHER")).toBe(false);
    expect(canTransition("PUBLISHED", "UNPUBLISHED", "TEACHER")).toBe(false);
    expect(canTransition("IN_REVIEW", "PUBLISHED", "ADMIN")).toBe(true);
    expect(canTransition("IN_REVIEW", "CHANGES_REQUESTED", "ADMIN")).toBe(true);
    expect(canTransition("PUBLISHED", "UNPUBLISHED", "ADMIN")).toBe(true);
    expect(canTransition("UNPUBLISHED", "PUBLISHED", "ADMIN")).toBe(true);
    expect(canTransition("DRAFT", "PUBLISHED", "ADMIN")).toBe(false);
    expect(canTransition("DRAFT", "IN_REVIEW", "STUDENT")).toBe(false);
  });

  it("locks editing only while a course is in review", () => {
    expect(canEditCourse("DRAFT")).toBe(true);
    expect(canEditCourse("CHANGES_REQUESTED")).toBe(true);
    expect(canEditCourse("PUBLISHED")).toBe(true);
    expect(canEditCourse("UNPUBLISHED")).toBe(true);
    expect(canEditCourse("IN_REVIEW")).toBe(false);
  });

  it("records learning activity for students only", () => {
    expect(shouldRecordLearningActivity("STUDENT")).toBe(true);
    expect(shouldRecordLearningActivity("TEACHER")).toBe(false);
    expect(shouldRecordLearningActivity("ADMIN")).toBe(false);
  });
});

describe("submit checklist", () => {
  it("lists every missing piece", () => {
    expect(
      missingSubmitRequirements({
        summary: " ",
        coverImageKey: null,
        modules: [
          { title: "Week 1", lessons: [] },
          { title: "Week 2", lessons: [{ title: "Check", type: "QUIZ", questionCount: 0 }] },
        ],
      }),
    ).toEqual([
      "Add a cover image.",
      "Add a short summary.",
      "Add a lesson to “Week 1”.",
      "Add at least one question to “Check”.",
    ]);
  });

  it("accepts a course that has a cover, summary, and a lesson in every module", () => {
    expect(
      missingSubmitRequirements({
        summary: "A short introduction",
        coverImageKey: "covers/welcome.png",
        modules: [{ title: "Start", lessons: [{ title: "Welcome", type: "VIDEO", questionCount: 0 }] }],
      }),
    ).toEqual([]);
  });
});
