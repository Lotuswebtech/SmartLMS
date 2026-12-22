"use client";

import { SignUp } from "@clerk/nextjs";

export function ClerkSignUp({
  redirectUrl,
  emailAddress,
}: {
  redirectUrl: string;
  emailAddress?: string;
}) {
  return (
    <SignUp
      routing="hash"
      forceRedirectUrl={redirectUrl}
      signInUrl="/login"
      initialValues={emailAddress ? { emailAddress } : undefined}
      appearance={{
        elements: {
          rootBox: "mx-auto w-full",
          card: "shadow-none border border-border/80",
        },
      }}
    />
  );
}
