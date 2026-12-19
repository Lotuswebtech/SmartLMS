"use client";

import { useEffect, useRef } from "react";

export function ReadingLesson({ html, onReachEnd }: { html: string; onReachEnd: () => void }) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting) && !doneRef.current) {
        doneRef.current = true;
        onReachEnd();
      }
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [onReachEnd]);

  return (
    <div>
      <article
        className="max-w-[70ch] text-base leading-7 [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-4 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <div ref={sentinelRef} className="h-px" aria-hidden />
    </div>
  );
}
