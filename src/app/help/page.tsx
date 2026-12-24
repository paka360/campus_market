import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { FAQ, SAFETY } from "@/content/policies";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "How it works", description: `How to buy and sell safely on ${SITE.name}.` };

const STEPS = [
  { who: "Buying", steps: ["Search or browse by category and campus.", "Tap Contact the seller, then call or WhatsApp them.", "Meet on campus, check the item and pay the seller directly."] },
  { who: "Selling", steps: ["Create a seller account with your phone number.", "Add photos, a price and an honest description.", "Reply to buyers, then mark the item as sold."] },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl sm:text-4xl">How it works</h1>
      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        {STEPS.map((s) => (
          <section key={s.who}>
            <h2 className="text-xl">{s.who}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">{s.steps.map((t) => <li key={t}>{t}</li>)}</ol>
          </section>
        ))}
      </div>
      <section id="safety" className="card mt-10 p-6">
        <h2 className="flex items-center gap-2 text-xl"><ShieldCheck className="h-5 w-5 text-good" /> Staying safe</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">{SAFETY.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>
      <h2 className="mt-10 text-xl">Common questions</h2>
      <div className="card mt-4 divide-y divide-line">
        {FAQ.map((f) => (
          <details key={f.q} className="group px-5">
            <summary className="flex list-none items-center justify-between gap-4 py-4 font-semibold">{f.q}<span aria-hidden="true" className="text-xl leading-none text-muted transition group-open:rotate-45">+</span></summary>
            <p className="pb-5 leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8">Ready? <Link className="link" href="/">Browse items</Link> or <Link className="link" href="/sell">sell something</Link>.</p>
      {SITE.email && <p className="mt-3">Still stuck? Email <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>}
    </div>
  );
}
