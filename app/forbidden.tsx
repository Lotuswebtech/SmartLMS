import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Access denied</h1>
      <p>You do not have permission to open this page.</p>
      <Link className="underline" href="/dashboard">
        Back to the dashboard
      </Link>
    </section>
  );
}
