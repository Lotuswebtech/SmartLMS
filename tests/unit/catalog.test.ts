import { describe, expect, it } from "vitest";
import {
  catalogHref,
  certificateNote,
  continueLessonId,
  enrollmentIsCurrent,
  escapeIlike,
  formatEstimatedTime,
  isShortSearch,
  lessonCountLabel,
  parseCatalogPage,
  parseCatalogSort,
} from "@/lib/domain/catalog";

describe("catalog search helpers", () => {
  it("uses a plain match for very short terms", () => {
    expect(isShortSearch("")).toBe(false);
    expect(isShortSearch(" a ")).toBe(true);
    expect(isShortSearch("ab")).toBe(true);
    expect(isShortSearch("temple")).toBe(false);
  });

  it("escapes LIKE wildcards", () => {
    expect(escapeIlike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });

  it("parses sort and page", () => {
    expect(parseCatalogSort("title")).toBe("title");
    expect(parseCatalogSort("newest")).toBe("newest");
    expect(parseCatalogSort("other")).toBe("newest");
    expect(parseCatalogPage("2")).toBe(2);
    expect(parseCatalogPage("0")).toBe(1);
    expect(parseCatalogPage("nope")).toBe(1);
  });
});

describe("catalog display", () => {
  it("formats estimated time", () => {
    expect(formatEstimatedTime(0)).toBe("0 min");
    expect(formatEstimatedTime(45)).toBe("45 min");
    expect(formatEstimatedTime(60)).toBe("1 h");
    expect(formatEstimatedTime(135)).toBe("2 h 15 min");
  });

  it("labels lesson counts", () => {
    expect(lessonCountLabel(1)).toBe("1 lesson");
    expect(lessonCountLabel(6)).toBe("6 lessons");
  });

  it("builds shareable catalog links", () => {
    expect(catalogHref({ q: "temple", sort: "title", page: 2 })).toBe("/courses?q=temple&sort=title&page=2");
    expect(catalogHref({ categorySlug: "history" })).toBe("/courses/category/history");
    expect(catalogHref({})).toBe("/courses");
  });

  it("reads the certificate threshold into the note", () => {
    expect(certificateNote(75)).toContain("75%");
    expect(certificateNote(80)).toContain("80%");
  });
});

describe("continue and enrollment", () => {
  const lessons = [
    { id: "a", completed: true },
    { id: "b", completed: false },
  ];

  it("returns the last lesson when it is still visible", () => {
    expect(continueLessonId(lessons, "a")).toBe("a");
  });

  it("returns the first incomplete lesson when there is no last lesson", () => {
    expect(continueLessonId(lessons, null)).toBe("b");
    expect(continueLessonId(lessons, "missing")).toBe("b");
  });

  it("treats a left enrollment as closed", () => {
    expect(enrollmentIsCurrent(null)).toBe(false);
    expect(enrollmentIsCurrent({ leftAt: new Date() })).toBe(false);
    expect(enrollmentIsCurrent({ leftAt: null })).toBe(true);
  });
});
