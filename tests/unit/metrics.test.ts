import { describe, expect, it } from "vitest";
import {
  averageProgress,
  completionRate,
  csvCell,
  fillWeeks,
  formatPercent,
  isActiveStudent,
  resolveDateRange,
  toCsv,
} from "@/lib/domain/metrics";

describe("completion rate", () => {
  it("is 25% for 10 completions out of 40 enrollments", () => {
    expect(completionRate(10, 40)).toBe(25);
    expect(formatPercent(25)).toBe("25%");
  });

  it("is a dash when there are no enrollments", () => {
    expect(completionRate(0, 0)).toBeNull();
    expect(formatPercent(null)).toBe("—");
    expect(averageProgress(0, 0)).toBeNull();
  });
});

describe("active student", () => {
  const now = new Date("2026-12-15T00:00:00.000Z");

  it("includes a lesson or quiz within the last 30 days", () => {
    expect(isActiveStudent(new Date("2026-11-15T00:00:00.000Z"), now)).toBe(true);
    expect(isActiveStudent(new Date("2026-11-14T23:59:59.000Z"), now)).toBe(false);
    expect(isActiveStudent(null, now)).toBe(false);
  });
});

describe("date range", () => {
  const now = new Date("2026-12-15T12:00:00.000Z");

  it("defaults an unknown preset to the last 30 days", () => {
    const range = resolveDateRange("30d", undefined, undefined, now);
    expect(range.label).toBe("Last 30 days");
    expect(range.from?.toISOString()).toBe("2026-11-15T12:00:00.000Z");
    expect(range.to).toEqual(now);
  });

  it("uses an inclusive custom range and falls back when the dates are reversed", () => {
    const range = resolveDateRange("custom", "2026-12-01", "2026-12-03", now);
    expect(range.label).toBe("Custom 2026-12-01 to 2026-12-03");
    expect(range.from?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(range.to?.toISOString()).toBe("2026-12-04T00:00:00.000Z");
    expect(resolveDateRange("custom", "2026-12-10", "2026-12-01", now).label).toBe("Last 30 days");
    expect(resolveDateRange("all", undefined, undefined, now)).toMatchObject({ from: null, to: null, label: "All time" });
  });
});

describe("weekly series", () => {
  it("fills weeks that had no signups", () => {
    const filled = fillWeeks(
      [{ week: "2026-12-07", signups: 2, enrollments: 1 }],
      new Date("2026-12-01T00:00:00.000Z"),
      new Date("2026-12-15T00:00:00.000Z"),
    );
    expect(filled.map((point) => point.week)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14"]);
    expect(filled[0]).toEqual({ week: "2026-11-30", signups: 0, enrollments: 0 });
    expect(filled[1].signups).toBe(2);
  });
});

describe("csv escaping", () => {
  it("quotes commas, quotes, and line breaks, and neutralizes formulas", () => {
    expect(csvCell("Ada")).toBe("Ada");
    expect(csvCell('Say "hello", friend')).toBe('"Say ""hello"", friend"');
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(toCsv([["Course", "Rate"], ["Welcome, part 1", "25%"]])).toBe(
      'Course,Rate\r\n"Welcome, part 1",25%\r\n',
    );
  });
});
