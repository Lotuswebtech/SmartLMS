export function RelativeTime({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {formatRelative(iso)}
    </time>
  );
}

function formatRelative(iso: string): string {
  const date = new Date(iso);
  const diff = date.getTime() - Date.now();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const abs = Math.abs(diff);
  const format = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (abs < hour) {
    return format.format(Math.round(diff / minute), "minute");
  }
  if (abs < day) {
    return format.format(Math.round(diff / hour), "hour");
  }
  return format.format(Math.round(diff / day), "day");
}
