import Link from "next/link";

export default function AdminPage() {
  return (
    <section className="flex flex-col gap-3 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
      <p className="text-muted-foreground">
        Manage <Link className="underline" href="/admin/users">users</Link> and{" "}
        <Link className="underline" href="/admin/invitations">teacher invitations</Link>.
      </p>
    </section>
  );
}
