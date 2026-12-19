import { describe, expect, it } from "vitest";
import {
  addWatchSegment,
  floorPercent,
  videoIsComplete,
  watchedSeconds,
} from "@/lib/domain/watch";

describe("watched video segments", () => {
  it("does not count a skip to the end", () => {
    const played = addWatchSegment([], 0, 5);
    const skipped = addWatchSegment(played, 90, 100);
    expect(watchedSeconds(skipped)).toBe(15);
    expect(videoIsComplete(watchedSeconds(skipped), 100)).toBe(false);
  });

  it("merges overlapping ranges", () => {
    const segments = addWatchSegment(addWatchSegment([], 0, 10), 8, 12);
    expect(segments).toEqual([{ start: 0, end: 12 }]);
    expect(watchedSeconds(segments)).toBe(12);
  });

  it("completes at 90 percent watched", () => {
    expect(videoIsComplete(89, 100)).toBe(false);
    expect(videoIsComplete(90, 100)).toBe(true);
    expect(videoIsComplete(10, 0)).toBe(false);
  });
});

describe("floorPercent", () => {
  it("matches the progress formula", () => {
    expect(floorPercent(7, 20)).toBe(35);
    expect(floorPercent(0, 0)).toBe(0);
  });
});
