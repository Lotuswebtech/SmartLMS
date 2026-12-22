"use client";

import { SignIn } from "@clerk/nextjs";

export function ClerkSignIn({ redirectUrl }: { redirectUrl: string }) {
  return (
    <SignIn
      routing="hash"
      forceRedirectUrl={redirectUrl}
      signUpUrl="/signup"
      appearance={{
        elements: {
          rootBox: "mx-auto w-full",
          card: "shadow-none border border-border/80",
        },
      }}
    />
  );
}
