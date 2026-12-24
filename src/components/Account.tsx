"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LogOut, Plus } from "lucide-react";
import { errorText, useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { prettyPhone, priceLabel, timeAgo } from "@/lib/format";
import { UNIVERSITIES } from "@/lib/site";
import type { Listing, ListingStatus, Me } from "@/lib/types";
import { useAction } from "./AuthForms";
import { ContactFields, readContact, type ContactValue } from "./ContactFields";
import ListingCard from "./ListingCard";
import RequireUser from "./RequireUser";
import { Dialog, Empty, ErrorNote, Note, PageLoading, Photo, Spinner } from "./ui";

type Tab = "items" | "saved" | "details";

export default function Account() {
  return <RequireUser>{(me) => <Inner key={me.id} me={me} />}</RequireUser>;
}

function Inner({ me }: { me: Me }) {
  const selling = me.role === "seller";
  const [tab, setTab] = useState<Tab>(selling ? "items" : "saved");
  const tabs: [Tab, string][] = [["items", "My items"], ["saved", "Saved"], ["details", "My details"]];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Hi, {me.full_name}</h1>
          <p className="mt-1 text-muted">{selling ? "Seller" : "Buyer"} account · {me.email}</p>
        </div>
        <button className="btn btn-plain" onClick={() => void backend.signOut()}><LogOut className="h-4 w-4" /> Sign out</button>
      </div>
      {me.is_blocked && <div className="mt-6"><ErrorNote>The site admins have blocked this account. Your items are hidden and you can&apos;t contact sellers.</ErrorNote></div>}
      <div className="mt-8 flex gap-1 border-b border-line" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`-mb-px min-h-11 border-b-[3px] px-3 text-sm font-semibold sm:px-5 ${tab === id ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"}`}>{label}</button>
        ))}
      </div>
      <div className="mt-6">{tab === "items" ? <MyItems me={me} /> : tab === "saved" ? <Saved /> : <Details me={me} />}</div>
    </div>
  );
}

function useList(fetcher: () => Promise<Listing[]>) {
  const [items, setItems] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(() => fetcher().then((l) => { setItems(l); setError(""); }, (e) => setError(errorText(e))), [fetcher]);
  useEffect(() => void reload(), [reload]);
  return { items, error, reload };
}
const fetchMine = () => backend.myListings();
const fetchSaved = () => backend.savedListings();

const STATUS: Record<ListingStatus, string> = { available: "For sale", sold: "Sold", removed: "Removed by the admins" };

function MyItems({ me }: { me: Me }) {
  const { items, error, reload } = useList(fetchMine);
  const [deleting, setDeleting] = useState<Listing | null>(null);
  const action = useAction();
  if (me.role !== "seller" && !items?.length)
    return <Empty title="Have something to sell?"><p>Switch on selling and list your first item.</p><Link href="/sell" className="btn btn-primary mt-4">Start selling</Link></Empty>;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!items) return <PageLoading />;
  if (!items.length)
    return <Empty title="You haven't listed anything yet"><Link href="/sell" className="btn btn-primary mt-3"><Plus className="h-4 w-4" /> Sell an item</Link></Empty>;
  return (
    <div className="space-y-3">
      <ErrorNote>{!deleting && action.error}</ErrorNote>
      {items.map((l) => (
        <div key={l.id} className="card flex flex-wrap items-center gap-4 p-3 sm:p-4">
          <Photo path={l.photos[0]} alt={l.title} category={l.category} className="h-20 w-20 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 basis-40">
            <Link href={`/item/${l.id}`} className="line-clamp-2 break-words font-semibold hover:underline">{l.title}</Link>
            <p className="font-extrabold tabular-nums">{priceLabel(l.price)}</p>
            <p className="text-sm text-muted">{STATUS[l.status]} · {timeAgo(l.created_at)}</p>
          </div>
          {l.status !== "removed" && (
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <button className="btn btn-plain !px-4" disabled={action.busy} onClick={() => void action.run(async () => { await backend.setStatus(l.id, l.status === "sold" ? "available" : "sold"); await reload(); })}>
                {l.status === "sold" ? "Put back on sale" : "Mark as sold"}
              </button>
              <Link className="btn btn-plain !px-4" href={`/sell/${l.id}`} aria-label={`Edit ${l.title}`}>Edit</Link>
              <button className="btn btn-danger !px-4" aria-label={`Delete ${l.title}`} onClick={() => setDeleting(l)}>Delete</button>
            </div>
          )}
        </div>
      ))}
      {deleting && (
        <Dialog title="Delete this item?" onClose={() => setDeleting(null)}>
          <p>&ldquo;{deleting.title}&rdquo; and its photos will be gone for good. If it sold, you can mark it as sold instead.</p>
          <div className="mt-4"><ErrorNote>{action.error}</ErrorNote></div>
          <button className="btn btn-danger mt-4 w-full" disabled={action.busy} onClick={() => void action.run(async () => { await backend.deleteListing(deleting.id); setDeleting(null); await reload(); })}>{action.busy && <Spinner />} Delete item</button>
        </Dialog>
      )}
    </div>
  );
}

function Saved() {
  const { savedIds } = useAuth();
  const { items, error } = useList(fetchSaved);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!items) return <PageLoading />;
  const shown = items.filter((i) => savedIds.has(i.id));
  if (!shown.length) return <Empty title="No saved items">Tap the heart on an item to keep it here. <Link className="link" href="/">Browse items</Link></Empty>;
  return <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{shown.map((i) => <ListingCard key={i.id} item={i} />)}</div>;
}

function Details({ me }: { me: Me }) {
  const { refresh } = useAuth();
  const [name, setName] = useState(me.full_name);
  const [university, setUniversity] = useState(me.university);
  const [contact, setContact] = useState<ContactValue>({
    phone: me.phone ? prettyPhone(me.phone) : "",
    onWhatsapp: !me.phone || me.whatsapp === me.phone ? "same" : me.whatsapp ? "other" : "none",
    whatsapp: me.whatsapp && me.whatsapp !== me.phone ? prettyPhone(me.whatsapp) : "",
  });
  const [saved, setSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const action = useAction();
  const removal = useAction();
  return (
    <div className="max-w-lg space-y-8">
      <form className="space-y-5" onChange={() => setSaved(false)} onSubmit={(e) => {
        e.preventDefault();
        void action.run(async () => {
          if (name.trim().length < 2) throw new Error("Enter your name.");
          await backend.updateMe({ full_name: name.trim(), university, ...(me.role === "seller" ? readContact(contact) : {}) });
          await refresh();
          setSaved(true);
        });
      }}>
        <label className="block"><span className="label">Your name</span><input className="field" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block"><span className="label">University</span>
          <select className="field" required value={university} onChange={(e) => setUniversity(e.target.value)}>
            {!UNIVERSITIES.includes(university) && <option value={university} disabled={!university}>{university || "Choose your university"}</option>}
            {UNIVERSITIES.map((u) => <option key={u}>{u}</option>)}
          </select>
        </label>
        {me.role === "seller" && <ContactFields value={contact} onChange={setContact} />}
        <ErrorNote>{action.error}</ErrorNote>
        {saved && <Note>Your details are saved.</Note>}
        <button className="btn btn-primary" disabled={action.busy}>{action.busy && <Spinner />} Save details</button>
      </form>
      <div className="border-t border-line pt-6">
        <h2 className="text-lg">Delete my account</h2>
        <p className="mt-1 text-sm text-muted">Removes your details, items, photos and saved list.</p>
        <button className="btn btn-danger mt-3" onClick={() => setLeaving(true)}>Delete my account</button>
      </div>
      {leaving && (
        <Dialog title="Delete your account?" onClose={() => setLeaving(false)}>
          <p>This can&apos;t be undone. Everything you&apos;ve listed will be removed.</p>
          <div className="mt-4"><ErrorNote>{removal.error}</ErrorNote></div>
          <button className="btn btn-danger mt-4 w-full" disabled={removal.busy} onClick={() => void removal.run(async () => { await backend.deleteAccount(); await refresh(); })}>{removal.busy && <Spinner />} Delete everything</button>
        </Dialog>
      )}
    </div>
  );
}
