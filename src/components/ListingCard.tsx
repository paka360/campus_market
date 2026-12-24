"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { priceLabel, timeAgo } from "@/lib/format";
import { shortUni } from "@/lib/site";
import { CONDITIONS, type Listing } from "@/lib/types";
import { Photo } from "./ui";

export function SaveButton({ id, title, className = "" }: { id: string; title: string; className?: string }) {
  const { me, savedIds, toggleSaved } = useAuth();
  const router = useRouter();
  const saved = savedIds.has(id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`}
      onClick={() => (me ? void toggleSaved(id).catch(console.error) : router.push(`/login?next=/item/${id}`))}
      className={`flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface hover:bg-sunken ${className}`}
    >
      <Heart className={`h-5 w-5 ${saved ? "fill-danger text-danger" : ""}`} />
    </button>
  );
}

export default function ListingCard({ item }: { item: Listing }) {
  return (
    <article className="card group relative flex flex-col overflow-hidden transition-shadow hover:shadow-lg hover:shadow-black/10">
      <div className="relative">
        <Photo path={item.photos[0]} alt={item.title} category={item.category} className="aspect-[4/3] w-full" />
        {item.status === "sold" && <span className="absolute left-2 top-2 rounded-md bg-ink px-2.5 py-1 text-xs font-bold text-page">Sold</span>}
      </div>
      <SaveButton id={item.id} title={item.title} className="absolute right-2 top-2 z-10" />
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="text-lg font-extrabold tabular-nums">
          <span className="mr-2">{priceLabel(item.price)}</span>
          {item.negotiable && <span className="inline-block text-xs font-medium text-muted">negotiable</span>}
        </p>
        <h3 className="mt-0.5 line-clamp-2 break-words text-[0.95rem] sm:text-base font-semibold leading-snug">
          {/* The link stretches over the whole card. */}
          <Link href={`/item/${item.id}`} className="after:absolute after:inset-0 group-hover:underline">{item.title}</Link>
        </h3>
        <p className="mt-auto flex flex-wrap justify-between gap-x-3 pt-3 text-sm text-muted">
          <span>{CONDITIONS[item.condition]}{item.seller.university && ` · ${shortUni(item.seller.university)}`}</span>
          <span>{timeAgo(item.created_at)}</span>
        </p>
      </div>
    </article>
  );
}
