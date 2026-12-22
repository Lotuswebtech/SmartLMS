import type { NextConfig } from "next";

function contentSecurityPolicy(): string {
  const extra: string[] = [];
  for (const value of [process.env.S3_ENDPOINT, process.env.NEXT_PUBLIC_ANALYTICS_SRC]) {
    if (!value) continue;
    try {
      extra.push(new URL(value).origin);
    } catch {
      // Ignore an unset or invalid optional URL.
    }
  }
  const extraSources = extra.join(" ");
  const clerkSources = [
    "https://*.clerk.accounts.dev",
    "https://*.clerk.com",
    "https://clerk.sure-aardvark-9108.accounts.dev",
    "https://sure-aardvark-9108.clerk.accounts.dev",
    "https://challenges.cloudflare.com",
  ].join(" ");
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    "https://www.youtube.com",
    "https://www.youtube-nocookie.com",
    "https://s.ytimg.com",
    "https://player.vimeo.com",
    clerkSources,
    extraSources,
  ];
  if (process.env.NODE_ENV !== "production") {
    scriptSrc.push("'unsafe-eval'");
  }
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    `script-src ${scriptSrc.filter(Boolean).join(" ")}`,
    `worker-src 'self' blob: ${clerkSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://s.ytimg.com https://player.vimeo.com ${clerkSources} ${extraSources}`,
    `frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com ${clerkSources}`,
    "frame-ancestors 'self'",
    "media-src 'self' https: blob:",
  ].join("; ");
}

const nextConfig: NextConfig = {
  images: {
    localPatterns: [{ pathname: "/api/files/**" }],
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    authInterrupts: true,
    serverActions: {
      bodySizeLimit: "40mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy(),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
