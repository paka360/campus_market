"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { errorText } from "@/lib/auth";
import { PAGE_SIZE, backend } from "@/lib/backend";
import { SITE, UNIVERSITIES, shortUni } from "@/lib/site";
import { CATEGORIES, CONDITIONS, SORTS, type Category, type Condition, type Filters, type Listing, type Sort } from "@/lib/types";
import ListingCard from "./ListingCard";
import { CATEGORY_ICONS, Empty, ErrorNote, Spinner } from "./ui";

const amount = (v: string | null) => (v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : undefined);

/** The address bar holds the filters, so a search can be shared or bookmarked. */
function readFilters(p: URLSearchParams): Filters {
  const cat = p.get("category") ?? "";
  const cond = p.get("condition") ?? "";
  const sort = p.get("sort") ?? "";
  return {
    q: p.get("q") || undefined,
    category: cat in CATEGORIES ? (cat as Category) : undefined,
    condition: cond in CONDITIONS ? (cond as Condition) : undefined,
    university: p.get("campus") || undefined,
    min: amount(p.get("min")),
    max: amount(p.get("max")),
    seller: p.get("seller") || undefined,
    sort: sort in SORTS ? (sort as Sort) : undefined,
  };
}

export default function Browse() {
  const params = useSearchParams();
  const router = useRouter();
  const key = params.toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(key)), [key]);
  const [items, setItems] = useState<Listing[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(filters.q ?? "");
  const request = useRef(0);

  useEffect(() => setQ(filters.q ?? ""), [filters.q]);

  const load = async (offset: number) => {
    const mine = ++request.current;
    setLoading(true);
    setError("");
    try {
      const page = await backend.listListings(filters, offset);
      if (mine !== request.current) return;
      setItems((prev) => (offset ? [...(prev ?? []), ...page.items.filter((i) => !prev?.some((p) => p.id === i.id))] : page.items));
      setTotal(page.total);
    } catch (e) {
      if (mine === request.current) setError(errorText(e));
    } finally {
      if (mine === request.current) setLoading(false);
    }
  };
  useEffect(() => {
    void load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(key);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.replace(next.size ? `/?${next}` : "/", { scroll: false });
  };

  const extra = [filters.condition, filters.university, filters.min, filters.max].filter((v) => v !== undefined).length;
  const filtered = extra > 0 || !!(filters.q || filters.category || filters.seller);
  const sellerName = filters.seller && items?.[0]?.seller.full_name;

  return (
    <>
      <section className="overflow-hidden bg-band text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-9 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_25rem]">
          <div>
          <h1 className="max-w-2xl text-3xl leading-tight sm:text-[2.75rem]">{SITE.tagline}</h1>
          <p className="mt-3 max-w-xl text-white/85">Find an item, message the seller, meet on campus. No fees, and no payments on the site.</p>
          <form
            role="search"
            className="mt-6 flex max-w-2xl gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              set({ q: q.trim() || undefined });
            }}
          >
            <label className="relative flex-1">
              <span className="sr-only">Search items</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <input type="search" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value && filters.q) set({ q: undefined }); }} placeholder="Fridge, textbook…" className="field !min-h-12 !pl-11" maxLength={80} />
            </label>
            <button className="btn btn-mark !min-h-12">Search</button>
          </form>
          </div>
          <HeroTags onPick={(c) => set({ category: c })} />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-5 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Category">
          {[undefined, ...(Object.keys(CATEGORIES) as Category[])].map((c) => {
            const on = filters.category === c;
            const Icon = c && CATEGORY_ICONS[c];
            return (
              <button key={c ?? "all"} aria-pressed={on} onClick={() => set({ category: c })}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold ${on ? "border-ink bg-ink text-page" : "border-line bg-surface hover:bg-sunken"}`}>
                {Icon && <Icon className="h-4 w-4" />} {c ? CATEGORIES[c] : "All items"}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl" aria-live="polite">
            {items === null ? "Items for sale" : `${total} ${total === 1 ? "item" : "items"} for sale`}
            {sellerName && ` by ${sellerName}`}
          </h2>
          <div className="flex items-center gap-2">
            <button className="btn btn-plain !px-4" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
              <SlidersHorizontal className="h-4 w-4" /> Filters{extra > 0 && ` (${extra})`}
            </button>
            <label>
              <span className="sr-only">Sort by</span>
              <select className="field !text-sm font-semibold" value={filters.sort ?? "newest"} onChange={(e) => set({ sort: e.target.value === "newest" ? undefined : e.target.value })}>
                {Object.entries(SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
        </div>

        {open && (
          <div id="filters" className="card mt-4 grid grid-cols-2 gap-4 p-4 lg:grid-cols-4">
            <label className="col-span-2 sm:col-span-1"><span className="label">Campus</span>
              <select className="field" value={filters.university ?? ""} onChange={(e) => set({ campus: e.target.value || undefined })}>
                <option value="">All campuses</option>
                {UNIVERSITIES.map((u) => <option key={u}>{u}</option>)}
              </select>
            </label>
            <label className="col-span-2 sm:col-span-1"><span className="label">Condition</span>
              <select className="field" value={filters.condition ?? ""} onChange={(e) => set({ condition: e.target.value || undefined })}>
                <option value="">Any condition</option>
                {Object.entries(CONDITIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            {(["min", "max"] as const).map((k) => (
              <label key={k}><span className="label">{k === "min" ? "Min price (GH₵)" : "Max price (GH₵)"}</span>
                <input key={filters[k] ?? ""} className="field" type="number" min={0} inputMode="decimal" defaultValue={filters[k] ?? ""} placeholder={k === "min" ? "0" : "Any"}
                  onBlur={(e) => e.target.value !== String(filters[k] ?? "") && set({ [k]: e.target.value || undefined })}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
              </label>
            ))}
          </div>
        )}

        {filtered && (
          <button className="link mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm" onClick={() => { setQ(""); router.replace("/", { scroll: false }); }}>
            <X className="h-4 w-4" /> Clear {filters.university && !filters.q && !filters.category && extra === 1 ? `${shortUni(filters.university)} filter` : "all filters"}
          </button>
        )}

        <div className="mt-4 space-y-4">
          <ErrorNote>{error}</ErrorNote>
          {items === null && !error && (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="card aspect-[3/4] animate-pulse !bg-sunken" />)}
            </div>
          )}
          {items?.length === 0 && !error && (
            <Empty title={filtered ? "Nothing matches that yet" : "No items yet"}>
              {filtered ? "Try a shorter search or clear the filters." : "Be the first to list something for sale."}
            </Empty>
          )}
          {!!items?.length && (
            <div className={`grid grid-cols-2 gap-3 transition-opacity sm:gap-5 md:grid-cols-3 lg:grid-cols-4 ${loading ? "opacity-60" : ""}`}>
              {items.map((i) => <ListingCard key={i.id} item={i} />)}
            </div>
          )}
          {items && items.length < total && items.length >= PAGE_SIZE && (
            <div className="pt-4 text-center">
              <button className="btn btn-plain" disabled={loading} onClick={() => void load(items.length)}>{loading && <Spinner />} Show more items</button>
            </div>
          )}
        </div>

        <section className="mt-14 flex flex-col items-start justify-between gap-5 rounded-xl bg-mark p-6 text-[#141a2e] sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-2xl">Got something you don&apos;t need?</h2>
            <p className="mt-1">Take a photo, set a price, and students on your campus will see it. Listing is free.</p>
          </div>
          <Link href="/sell" className="btn !min-h-12 shrink-0 bg-[#141a2e] !text-base text-white hover:bg-[#2a3354]">Sell an item</Link>
        </section>
      </div>
    </>
  );
}

const TAGS: { category: Category; label: string; className: string }[] = [
  { category: "books", label: "Textbooks", className: "-rotate-3 bg-mark text-[#141a2e]" },
  { category: "hostel", label: "Hostel gear", className: "translate-y-5 rotate-2 bg-white text-[#141a2e]" },
  { category: "electronics", label: "Laptops", className: "rotate-2 bg-white text-[#141a2e]" },
  { category: "phones", label: "Phones", className: "translate-y-5 -rotate-2 bg-[#141a2e] text-white" },
];

/** Price-tag shortcuts beside the headline on wide screens. Phones have the category row instead. */
function HeroTags({ onPick }: { onPick: (c: Category) => void }) {
  return (
    <div className="hidden grid-cols-2 gap-4 pb-5 lg:grid">
      {TAGS.map(({ category, label, className }) => {
        const Icon = CATEGORY_ICONS[category];
        return (
          <button key={category} onClick={() => onPick(category)} className={`relative flex h-32 flex-col justify-between rounded-xl rounded-tl-[2.25rem] p-4 text-left shadow-lg shadow-black/15 transition-transform hover:scale-[1.03] ${className}`}>
            <span className="absolute left-4 top-4 h-3.5 w-3.5 rounded-full bg-band" aria-hidden="true" />
            <Icon className="ml-auto h-10 w-10" strokeWidth={1.5} />
            <span className="text-lg font-bold">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
