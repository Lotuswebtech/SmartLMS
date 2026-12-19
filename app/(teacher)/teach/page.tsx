import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function TeachPage() {
  await requireRole(["TEACHER", "ADMIN"], "/teach");

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Teaching</h1>
      <p className="text-muted-foreground">Build courses, then submit them for an administrator to publish.</p>
      <Button asChild className="w-fit">
        <Link href="/teach/courses">Your courses</Link>
      </Button>
    </section>
  );
}
