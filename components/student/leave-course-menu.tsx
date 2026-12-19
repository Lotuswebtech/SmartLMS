"use client";

import { useState, useTransition } from "react";
import { MoreHorizontal } from "lucide-react";
import { leaveCourseAction } from "@/lib/student/enrollment-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function LeaveCourseMenu({ courseId, title }: { courseId: string; title: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={`Course menu for ${title}`} disabled={pending}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              if (!window.confirm(`Leave “${title}”? Your progress is kept if you enroll again.`)) {
                return;
              }
              setError(null);
              startTransition(async () => {
                const result = await leaveCourseAction({ courseId });
                if (result.error) {
                  setError(result.error);
                }
              });
            }}
          >
            Leave course
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
