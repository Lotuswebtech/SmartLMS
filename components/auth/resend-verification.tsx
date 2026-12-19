"use client";

import { useState } from "react";
import { resendVerificationAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export function ResendVerification() {
  const [message, setMessage] = useState<string | null>(null);

  async function onClick() {
    const result = await resendVerificationAction();
    setMessage(result.error ?? "Verification email sent. Check the server log in local development.");
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button type="button" variant="outline" onClick={onClick}>
        Resend email
      </Button>
      {message ? <p className="text-sm">{message}</p> : null}
    </div>
  );
}
