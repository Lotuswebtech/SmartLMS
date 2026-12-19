"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reissueCertificateAction, revokeCertificateAction } from "@/lib/admin/certificate-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function CertificateAdmin({ code, revoked }: { code: string; revoked: boolean }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function revoke() {
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await revokeCertificateAction({ code, reason });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage(result.message ?? "Certificate revoked.");
    router.refresh();
  }

  async function reissue() {
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await reissueCertificateAction({ code });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage(result.message ?? "Certificate reissued.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {revoked ? <p>This certificate has been revoked</p> : null}
      <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="revoke-reason">
        Reason for revoking
        <Textarea id="revoke-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="destructive" disabled={pending || revoked} onClick={() => void revoke()}>
          {pending ? "Saving…" : "Revoke"}
        </Button>
        <Button type="button" variant="outline" disabled={pending || revoked} onClick={() => void reissue()}>
          Reissue with current name
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm">{message}</p> : null}
    </div>
  );
}
