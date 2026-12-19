import { Suspense } from "react";
import { connection } from "next/server";
import { sanitizeRichText } from "@/lib/sanitize";
import { getSettings } from "@/lib/settings";

export default function TermsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16">Loading…</p>}>
      <TermsBody />
    </Suspense>
  );
}

async function TermsBody() {
  await connection();
  const settings = await getSettings();
  const html = sanitizeRichText(settings.termsHtml);

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Terms of use</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
