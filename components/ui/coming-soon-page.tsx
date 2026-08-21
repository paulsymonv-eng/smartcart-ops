type ComingSoonPageProps = {
  title: string;
  description: string;
};

export function ComingSoonPage({ title, description }: ComingSoonPageProps) {
  return (
    <div className="mx-auto max-w-7xl">
      <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">{title}</p>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">Coming soon</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{description}</p>
      </section>
    </div>
  );
}
