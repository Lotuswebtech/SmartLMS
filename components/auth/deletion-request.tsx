"use client";

import { useState } from "react";
import { requestDeletionAction } from "@/lib/admin/actions";
import { Button } from "@/components/ui/button";

export function DeletionRequest({ requested }: { requested: boolean }) {
  const [done, setDone] = useState(requested);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onClick() {
    setError(null);
    setPending(true);
    const result = await requestDeletionAction();
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setDone(true);
  }

  if (done) {
    return <p>Deletion requested. An administrator will complete it.</p>;
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-sm text-muted-foreground">
        Ask an administrator to anonymize this account. Your course records stay for statistics.
      </p>
      <Button type="button" variant="outline" disabled={pending} onClick={onClick}>
        {pending ? "Sending…" : "Request account deletion"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
