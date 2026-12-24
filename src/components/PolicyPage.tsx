export default function PolicyPage({ title, intro, updated, sections }: { title: string; intro: string; updated: string; sections: { h: string; body: (string | string[])[] }[] }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      <p className="mt-6 text-lg leading-relaxed">{intro}</p>
      {sections.map((s) => (
        <section key={s.h} className="mt-8 leading-relaxed">
          <h2 className="text-xl">{s.h}</h2>
          {s.body.map((b, i) => Array.isArray(b)
            ? <ul key={i} className="mt-2 list-disc space-y-1.5 pl-5">{b.map((li) => <li key={li}>{li}</li>)}</ul>
            : <p key={i} className="mt-2">{b}</p>)}
        </section>
      ))}
    </div>
  );
}
