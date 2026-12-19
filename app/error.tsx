"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/http/report-error";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void reportClientError({ message: error.message, digest: error.digest });
  }, [error]);

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <p>The page could not be loaded. Try again, or come back in a moment.</p>
      <Button type="button" onClick={() => reset()}>
        Try again
      </Button>
    </section>
  );
}
