"use client";

export function LocalDate({ value }: { value: string | null }) {
  if (!value) {
    return <>—</>;
  }
  return <>{new Date(value).toLocaleString()}</>;
}
