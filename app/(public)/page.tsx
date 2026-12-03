import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:py-24">
      <h1 className="max-w-xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Learn something meaningful — free
      </h1>
      <p className="max-w-lg text-base text-muted-foreground sm:text-lg">
        Self-paced courses with videos, readings, quizzes, and certificates —
        open to everyone.
      </p>
      <Button asChild size="lg">
        <Link href="/catalog">Browse courses</Link>
      </Button>
    </section>
  );
}
