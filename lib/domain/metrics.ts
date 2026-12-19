export const ACTIVE_STUDENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type RangePreset = "7d" | "30d" | "90d" | "all" | "custom";

export type ResolvedRange = {
  preset: RangePreset;
  /** Inclusive start. Null means all time. */
  from: Date | null;
  /** Exclusive end. Null means all time. */
  to: Date | null;
  label: string;
};

export type WeekPoint = {
  week: string;
  signups: number;
  enrollments: number;
};

const presets = new Set<RangePreset>(["7d", "30d", "90d", "all", "custom"]);

/** COMPLETED enrollments ÷ all enrollments, as a whole-number percent. No enrollments → null ("—"). */
export function completionRate(completed: number, enrolled: number): number | null {
  if (enrolled <= 0) {
    return null;
  }
  return Math.round((completed / enrolled) * 100);
}

/** Mean progress. No enrollments → null. */
export function averageProgress(progressTotal: number, enrolled: number): number | null {
  if (enrolled <= 0) {
    return null;
  }
  return Math.round(progressTotal / enrolled);
}

export function averageScore(scoreTotal: number, attempts: number): number | null {
  if (attempts <= 0) {
    return null;
  }
  return Math.round(scoreTotal / attempts);
}

export function passRate(passed: number, attempts: number): number | null {
  if (attempts <= 0) {
    return null;
  }
  return Math.round((passed / attempts) * 100);
}

export function formatPercent(value: number | null): string {
  return value == null ? "—" : `${value}%`;
}

/** A student who completed a lesson or submitted a quiz within the last 30 days. */
export function isActiveStudent(lastActivityAt: Date | null, now: Date): boolean {
  if (!lastActivityAt) {
    return false;
  }
  return now.getTime() - lastActivityAt.getTime() <= ACTIVE_STUDENT_WINDOW_MS;
}

export function enrollmentStatusLabel(status: "ACTIVE" | "COMPLETED", active: boolean): string {
  const base = status === "COMPLETED" ? "Completed" : "In progress";
  return active ? `${base} · Active` : base;
}

export function parseRangePreset(value: string | undefined): RangePreset {
  return value && presets.has(value as RangePreset) ? (value as RangePreset) : "30d";
}

export function resolveDateRange(
  preset: RangePreset,
  fromInput: string | undefined,
  toInput: string | undefined,
  now: Date,
): ResolvedRange {
  if (preset === "all") {
    return { preset, from: null, to: null, label: "All time" };
  }
  if (preset === "custom") {
    const from = parseUtcDay(fromInput);
    const toDay = parseUtcDay(toInput);
    if (!from || !toDay || from.getTime() > toDay.getTime()) {
      return resolveDateRange("30d", undefined, undefined, now);
    }
    return {
      preset,
      from,
      to: new Date(toDay.getTime() + 24 * 60 * 60 * 1000),
      label: `Custom ${fromInput} to ${toInput}`,
    };
  }
  const days = preset === "7d" ? 7 : preset === "90d" ? 90 : 30;
  const labels: Record<"7d" | "30d" | "90d", string> = {
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "90d": "Last 90 days",
  };
  return {
    preset,
    from: new Date(now.getTime() - days * 24 * 60 * 60 * 1000),
    to: now,
    label: labels[preset],
  };
}

/** Monday (UTC) of the week containing date, as YYYY-MM-DD. */
export function weekKey(date: Date): string {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = day.getUTCDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  day.setUTCDate(day.getUTCDate() + mondayOffset);
  return day.toISOString().slice(0, 10);
}

/** Fills missing weeks so a line chart does not skip a quiet week. */
export function fillWeeks(points: WeekPoint[], from: Date | null, to: Date | null): WeekPoint[] {
  const byWeek = new Map(points.map((point) => [point.week, point]));
  let start = from ? weekKey(from) : null;
  let end = to ? weekKey(new Date(to.getTime() - 1)) : null;
  if (!start || !end) {
    const keys = [...byWeek.keys()].sort();
    if (keys.length === 0) {
      return [];
    }
    start = keys[0];
    end = keys[keys.length - 1];
  }
  const filled: WeekPoint[] = [];
  for (let cursor = start; cursor <= end; cursor = nextWeek(cursor)) {
    filled.push(byWeek.get(cursor) ?? { week: cursor, signups: 0, enrollments: 0 });
    if (filled.length > 60) {
      break;
    }
  }
  return filled;
}

export function csvCell(value: string | number | null): string {
  if (value == null) {
    return "";
  }
  let text = String(value);
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function csvRow(cells: Array<string | number | null>): string {
  return cells.map(csvCell).join(",");
}

export function toCsv(rows: Array<Array<string | number | null>>): string {
  return `${rows.map(csvRow).join("\r\n")}\r\n`;
}

function parseUtcDay(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function nextWeek(week: string): string {
  const date = new Date(`${week}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 7);
  return date.toISOString().slice(0, 10);
}
