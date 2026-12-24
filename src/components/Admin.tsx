"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { errorText } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { timeAgo } from "@/lib/format";
import { REPORT_REASONS, type Report } from "@/lib/types";
import { useAction } from "./AuthForms";
import RequireUser from "./RequireUser";
import { Empty, ErrorNote, PageLoading } from "./ui";

export default function Admin() {
  return (
    <RequireUser>
      {(me) => (
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <h1 className="mb-6 text-3xl">Reported items</h1>
          {me.is_admin ? <Reports /> : <Empty title="Admins only">This account isn&apos;t a site admin.</Empty>}
        </div>
      )}
    </RequireUser>
  );
}

function Reports() {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const { busy, error, run } = useAction();
  const load = useCallback(() => backend.listReports().then(setReports, (e) => setLoadError(errorText(e))), []);
  useEffect(() => void load(), [load]);
  if (loadError) return <ErrorNote>{loadError}</ErrorNote>;
  if (!reports) return <PageLoading />;
  if (!reports.length) return <Empty title="No reports">When a member reports an item, it shows up here.</Empty>;
  const act = (fn: () => Promise<void>) => void run(async () => { await fn(); await load(); });
  return (
    <div className="space-y-3">
      <ErrorNote>{error}</ErrorNote>
      {reports.map((r) => {
        const removed = r.listing?.status === "removed";
        return (
          <article key={r.id} className={`card p-5 ${r.resolved ? "opacity-70" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="break-words text-lg">{r.listing ? <Link className="hover:underline" href={`/item/${r.listing_id}`}>{r.listing_title}</Link> : r.listing_title}</h2>
                <p className="text-sm text-muted">Sold by {r.seller?.full_name ?? "a deleted account"} · reported {timeAgo(r.created_at)}</p>
              </div>
              <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${r.resolved ? "bg-sunken" : "bg-mark text-[#141a2e]"}`}>{r.resolved ? "Closed" : "Open"}</span>
            </div>
            <p className="mt-3 font-semibold">{REPORT_REASONS[r.reason]}</p>
            {r.details && <p className="mt-1 whitespace-pre-line break-words">{r.details}</p>}
            {!r.listing && <p className="mt-2 text-sm text-muted">The seller has deleted this item.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {r.listing && <button className={`btn ${removed ? "btn-plain" : "btn-danger"}`} disabled={busy} onClick={() => act(() => backend.setStatus(r.listing_id!, removed ? "available" : "removed"))}>{removed ? "Put item back" : "Remove item"}</button>}
              {r.seller && <button className={`btn ${r.seller.is_blocked ? "btn-plain" : "btn-danger"}`} disabled={busy} onClick={() => act(() => backend.setBlocked(r.seller_id!, !r.seller!.is_blocked))}>{r.seller.is_blocked ? "Unblock seller" : "Block seller"}</button>}
              {!r.resolved && <button className="btn btn-plain" disabled={busy} onClick={() => act(() => backend.resolveReport(r.id))}>Close report</button>}
            </div>
          </article>
        );
      })}
    </div>
  );
}
