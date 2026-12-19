"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/http/report-error";

export default function GlobalError({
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
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", margin: "2rem" }}>
        <h1>Something went wrong</h1>
        <p>SmartLMS hit an unexpected error. Try again.</p>
        <button type="button" onClick={() => reset()}>
          Try again
        </button>
      </body>
    </html>
  );
}
