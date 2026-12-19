export function LaterSection({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-3 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">This part comes in a later step.</p>
    </section>
  );
}
