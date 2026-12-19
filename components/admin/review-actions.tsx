"use client";

import { useState, useTransition } from "react";
import {
  publishCourseAction,
  reassignCourseAction,
  republishCourseAction,
  requestChangesAction,
  unpublishCourseAction,
} from "@/lib/admin/review-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ReviewActions({
  courseId,
  status,
  pendingUpdate,
  ownerId,
  teachers,
}: {
  courseId: string;
  status: string;
  pendingUpdate: boolean;
  ownerId: string;
  teachers: Array<{ id: string; name: string }>;
}) {
  const [comment, setComment] = useState("");
  const [nextOwnerId, setNextOwnerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        setError(result.error);
      }
    });
  }

  const canPublish = status === "IN_REVIEW" || (status === "PUBLISHED" && pendingUpdate);
  const canRequest = canPublish;
  const canUnpublish = status === "PUBLISHED";
  const canRepublish = status === "UNPUBLISHED";

  return (
    <div className="flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex flex-wrap gap-2">
        {canPublish ? (
          <Button type="button" disabled={pending} onClick={() => run(() => publishCourseAction({ courseId }))}>
            {status === "PUBLISHED" ? "Publish update" : "Publish"}
          </Button>
        ) : null}
        {canUnpublish ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => unpublishCourseAction({ courseId }))}>
            Unpublish
          </Button>
        ) : null}
        {canRepublish ? (
          <Button type="button" disabled={pending} onClick={() => run(() => republishCourseAction({ courseId }))}>
            Publish again
          </Button>
        ) : null}
      </div>
      {canRequest ? (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium" htmlFor="review-comment">
            Request changes
          </label>
          <Textarea
            id="review-comment"
            value={comment}
            maxLength={2000}
            placeholder="Tell the teacher what to change. At least 10 characters."
            onChange={(event) => setComment(event.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            disabled={pending}
            onClick={() => run(() => requestChangesAction({ courseId, comment }))}
          >
            Send comment
          </Button>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium" htmlFor="review-owner">
          Owner
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <select
            id="review-owner"
            className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
            value={nextOwnerId}
            onChange={(event) => setNextOwnerId(event.target.value)}
          >
            <option value="">Choose a teacher</option>
            {teachers
              .filter((teacher) => teacher.id !== ownerId)
              .map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </option>
              ))}
          </select>
          <Button
            type="button"
            variant="outline"
            disabled={pending || !nextOwnerId}
            onClick={() => run(() => reassignCourseAction({ courseId, ownerId: nextOwnerId }))}
          >
            Reassign
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
