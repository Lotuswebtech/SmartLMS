import type { Metadata } from "next";
import { cacheTag } from "next/cache";
import Link from "next/link";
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

export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  cacheTag("settings");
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
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider>
          <Suspense fallback={null}>
            <BrandingStyle />
          </Suspense>
          <header className="border-b bg-background">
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
          <footer className="border-t">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground">
              <Suspense fallback={<span>© Hindu Heritage Foundation of America</span>}>
                <FooterText />
              </Suspense>
              <nav aria-label="Legal" className="flex gap-4">
                <Link className="underline" href="/privacy">
                  Privacy
                </Link>
                <Link className="underline" href="/terms">
                  Terms
                </Link>
              </nav>
            </div>
          </footer>
          <Toaster />
          <WebAnalytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
