"use client";

import type { SaveState } from "@/components/teacher/use-autosave";
import { Button } from "@/components/ui/button";

export function SaveStatus({
  state,
  message,
  onRetry,
}: {
  state: SaveState;
  message: string | null;
  onRetry: () => void;
}) {
  if (state === "idle") {
    return null;
  }

  if (state === "saving") {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Saving…
      </p>
    );
  }

  if (state === "saved") {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Saved · just now
      </p>
    );
  }

  return (
    <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
      <span>{message ? `${message}. Couldn't save — retry` : "Couldn't save — retry"}</span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </p>
  );
}
