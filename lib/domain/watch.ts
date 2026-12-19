export type WatchSegment = { start: number; end: number };

/** Merges a played range. A jump forward does not count the gap. */
export function addWatchSegment(segments: WatchSegment[], start: number, end: number): WatchSegment[] {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return segments;
  }
  const next = [...segments, { start, end }].sort((a, b) => a.start - b.start);
  const merged: WatchSegment[] = [];
  for (const segment of next) {
    const last = merged[merged.length - 1];
    if (!last || segment.start > last.end) {
      merged.push({ ...segment });
    } else {
      last.end = Math.max(last.end, segment.end);
    }
  }
  return merged;
}

export function watchedSeconds(segments: WatchSegment[]): number {
  return segments.reduce((sum, segment) => sum + (segment.end - segment.start), 0);
}

/** A video lesson completes at 90% watched. Seeking to the end does not count. */
export function videoIsComplete(watched: number, duration: number): boolean {
  if (!Number.isFinite(watched) || !Number.isFinite(duration) || duration <= 0) {
    return false;
  }
  return watched / duration >= 0.9;
}

/** Progress shown on the dashboard and in the player. Prompt 11 adds the quiz rule. */
export function floorPercent(completed: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.floor((completed / total) * 100);
}

/** Continuous playback samples stay close together. A seek jumps further than this. */
export const WATCH_SAMPLE_GAP_SECONDS = 2.5;
