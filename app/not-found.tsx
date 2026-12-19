import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p>That page is not on SmartLMS. Check the address, or go back to the catalog.</p>
      <Link className="underline" href="/courses">
        Browse courses
      </Link>
    </section>
  );
}
