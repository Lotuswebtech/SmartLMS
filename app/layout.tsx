import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import "./globals.css";

import { WebAnalytics } from "@/components/analytics/web-analytics";
import { AuthNav, GuestLinks } from "@/components/auth-nav";
import { BrandingStyle, BrandLockup, BrandLockupFallback, FooterText } from "@/components/branding";
import { ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import "@/lib/env";
import { getSettings } from "@/lib/settings";
import { publicFilePath } from "@/lib/storage/paths";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const settings = await getSettings();
  return {
    title: {
      default: settings.siteName,
      template: `%s · ${settings.siteName}`,
    },
    description:
      "Free courses from Hindu Heritage Foundation of America. Enroll, learn, and earn a certificate.",
    icons: settings.faviconKey ? { icon: publicFilePath(settings.faviconKey) } : undefined,
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`h-full antialiased ${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
          <ThemeProvider>
            <Suspense fallback={null}>
              <BrandingStyle />
            </Suspense>
            <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
              <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Suspense fallback={<BrandLockupFallback />}>
                  <BrandLockup />
                </Suspense>
                <nav className="flex flex-wrap items-center gap-1">
                  <Button variant="ghost" asChild>
                    <Link href="/courses">Catalog</Link>
                  </Button>
                  <Suspense fallback={<GuestLinks />}>
                    <AuthNav />
                  </Suspense>
                </nav>
              </div>
            </header>
            <main className="flex-1">{children}</main>
            <footer className="border-t border-border/70 bg-background/60">
              <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground">
                <Suspense fallback={<span>© Hindu Heritage Foundation of America</span>}>
                  <FooterText />
                </Suspense>
                <nav aria-label="Legal" className="flex gap-4">
                  <Link className="underline underline-offset-4 hover:text-foreground" href="/privacy">
                    Privacy
                  </Link>
                  <Link className="underline underline-offset-4 hover:text-foreground" href="/terms">
                    Terms
                  </Link>
                </nav>
              </div>
            </footer>
            <Toaster />
            <WebAnalytics />
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
