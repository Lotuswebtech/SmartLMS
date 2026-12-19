import { Suspense } from "react";
import { connection } from "next/server";
import { sanitizeRichText } from "@/lib/sanitize";
import { getSettings } from "@/lib/settings";

export default function PrivacyPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading…</p>}>
      <PrivacyBody />
    </Suspense>
  );
}

async function PrivacyBody() {
  await connection();
  const settings = await getSettings();
  const html = sanitizeRichText(settings.privacyHtml);

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
