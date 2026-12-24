"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Armchair, Bike, BookOpen, Dumbbell, Laptop, Loader2, Package, Refrigerator, Shirt, Smartphone, X } from "lucide-react";
import { backend } from "@/lib/backend";
import { SITE } from "@/lib/site";
import type { Category } from "@/lib/types";

export const CATEGORY_ICONS: Record<Category, typeof Package> = {
  books: BookOpen, electronics: Laptop, phones: Smartphone, furniture: Armchair, hostel: Refrigerator,
  clothing: Shirt, transport: Bike, sports: Dumbbell, other: Package,
};

export function Logo() {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2 whitespace-nowrap text-base sm:gap-2.5 sm:text-lg font-extrabold tracking-tight">
      <svg viewBox="0 0 64 64" className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#2546d2" />
        <path d="M13 34V17a4 4 0 0 1 4-4h17a4 4 0 0 1 2.8 1.2l14 14a4 4 0 0 1 0 5.6L33.800 50.800a4 4 0 0 1-5.600 0l-14-14A4 4 0 0 1 13 34z" fill="#ffd83d" />
        <circle cx="24" cy="24" r="4.200" fill="#2546d2" />
      </svg>
      {SITE.name}
    </Link>
  );
}

/** A listing photo, or a plain category picture if there isn't one or it fails to load. */
export function Photo({ path, alt, category, className = "", eager = false }: { path?: string; alt: string; category: Category; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // Also catches images that failed before React attached onError.
    const img = ref.current;
    setFailed(Boolean(img?.complete && img.naturalWidth === 0));
  }, [path]);
  const Icon = CATEGORY_ICONS[category] ?? Package;
  if (!path || failed)
    return (
      <div className={`flex items-center justify-center bg-sunken ${className}`} role="img" aria-label={`${alt} (no photo)`}>
        <Icon className="h-1/3 max-h-28 w-1/3 max-w-28 text-link opacity-60" strokeWidth={1.25} />
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={backend.photoUrl(path)} alt={alt} loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} className={`bg-sunken object-cover ${className}`} />;
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{children}</p>;
}
export function Note({ children }: { children: React.ReactNode }) {
  return <p role="status" className="rounded-lg border border-line bg-sunken px-4 py-3 text-sm font-medium">{children}</p>;
}

export const Spinner = () => <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />;
export const PageLoading = () => (
  <div className="flex justify-center py-24 text-muted" role="status" aria-label="Loading"><Loader2 className="h-7 w-7 animate-spin" /></div>
);

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card px-6 py-14 text-center">
      <p className="text-lg font-bold">{title}</p>
      <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>
    </div>
  );
}

/** Native dialog: traps focus, closes on Escape or a click outside. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-0 text-ink backdrop:bg-black/60"
    >
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-sunken"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
