"use client";

import { useState } from "react";
import type { UploadKind } from "@/lib/domain/uploads";
import { publicFilePath } from "@/lib/storage/paths";
import { Button } from "@/components/ui/button";

export function FileField({
  kind,
  label,
  value,
  onChange,
  disabled = false,
  previewClassName = "h-12 w-auto max-w-full object-contain",
}: {
  kind: UploadKind;
  label: string;
  value: string;
  onChange: (key: string) => void;
  disabled?: boolean;
  previewClassName?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const preview = value && kind !== "pdf" ? publicFilePath(value) : "";

  async function onFile(file: File | undefined) {
    if (!file) {
      return;
    }
    setError(null);
    setPending(true);
    const body = new FormData();
    body.set("kind", kind);
    body.set("file", file);
    const response = await fetch("/api/uploads", { method: "POST", body });
    const payload = (await response.json()) as { key?: string; error?: string };
    setPending(false);
    if (!response.ok || !payload.key) {
      setError(payload.error ?? "The file could not be uploaded.");
      return;
    }
    onChange(payload.key);
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      {preview ? (
        // Branding images are uploaded by an administrator.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className={`rounded border ${previewClassName}`} />
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label={label}
          type="file"
          disabled={pending || disabled}
          onChange={(event) => onFile(event.target.files?.[0])}
          className="max-w-full text-sm"
        />
        {value ? (
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onChange("")}>
            Remove
          </Button>
        ) : null}
      </div>
      {pending ? <p className="text-sm">Uploading…</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
