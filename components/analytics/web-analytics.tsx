import Script from "next/script";

/**
 * Optional privacy-friendly analytics (Plausible or Umami).
 * Set NEXT_PUBLIC_ANALYTICS_SRC to the script URL. Leave it empty and nothing is loaded.
 * NEXT_PUBLIC_ANALYTICS_DOMAIN is the site domain some scripts expect (data-domain).
 */
export function WebAnalytics() {
  const src = process.env.NEXT_PUBLIC_ANALYTICS_SRC?.trim() ?? "";
  if (!src) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(src);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  const domain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim() ?? "";
  return <Script src={parsed.href} strategy="afterInteractive" data-domain={domain || undefined} />;
}
