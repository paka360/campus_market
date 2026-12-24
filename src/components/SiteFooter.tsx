import Link from "next/link";
import { SITE } from "@/lib/site";

const LINKS = [
  { href: "/", label: "Browse" },
  { href: "/sell", label: "Sell an item" },
  { href: "/help", label: "How it works and safety" },
  { href: "/terms", label: "Rules and terms" },
  { href: "/privacy", label: "Privacy" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-16 bg-foot text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 text-sm sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <p className="text-lg font-bold">{SITE.name}</p>
          <p className="mt-1 text-white/75">
            We put buyers and sellers in touch. We don&apos;t take payments, hold money or deliver items. You agree the deal and pay each other directly.
          </p>
          {SITE.email && <p className="mt-2"><a className="font-semibold text-mark hover:underline" href={`mailto:${SITE.email}`}>{SITE.email}</a></p>}
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          {LINKS.map((l) => <li key={l.href}><Link href={l.href} className="font-medium hover:underline">{l.label}</Link></li>)}
        </ul>
      </div>
    </footer>
  );
}
