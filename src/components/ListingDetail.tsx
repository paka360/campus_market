"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Flag, MapPin, MessageCircle, Pencil, Phone, Share2, ShieldCheck } from "lucide-react";
import { errorText, useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { monthYear, prettyPhone, priceLabel, timeAgo } from "@/lib/format";
import { SITE } from "@/lib/site";
import { CATEGORIES, CONDITIONS, REPORT_REASONS, type Contact, type Listing, type ReportReason } from "@/lib/types";
import ListingCard, { SaveButton } from "./ListingCard";
import { Dialog, Empty, ErrorNote, Note, PageLoading, Photo, Spinner } from "./ui";

export default function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const { me, ready } = useAuth();
  const [item, setItem] = useState<Listing | null | undefined>();
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState(0);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    if (!ready) return;
    backend.getListing(id).then(setItem, (e) => setError(errorText(e)));
  }, [id, ready, me?.id]);

  if (error) return <Wrap><ErrorNote>{error}</ErrorNote></Wrap>;
  if (item === undefined) return <PageLoading />;
  if (item === null)
    return <Wrap><Empty title="This item isn't available">It may have been sold or taken down. <Link className="link" href="/">Browse other items</Link></Empty></Wrap>;

  const mine = me?.id === item.seller_id;
  return (
    <Wrap>
      <nav aria-label="Breadcrumb" className="flex min-h-11 flex-wrap items-center gap-x-2 text-sm">
        <Link href="/" className="link">All items</Link><span aria-hidden="true" className="text-muted">/</span>
        <Link href={`/?category=${item.category}`} className="link">{CATEGORIES[item.category]}</Link>
      </nav>
      <div className="mt-1 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
        <div>
          <Photo eager path={item.photos[photo]} alt={item.title} category={item.category} className="card aspect-[4/3] w-full !object-contain" />
          {item.photos.length > 1 && (
            <div className="mt-3 flex gap-2">
              {item.photos.map((p, i) => (
                <button key={p} onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photo} className={`w-20 min-w-0 overflow-hidden rounded-lg border-2 ${i === photo ? "border-brand" : "border-line"}`}>
                  <Photo path={p} alt="" category={item.category} className="aspect-square w-full" />
                </button>
              ))}
            </div>
          )}
          <div className="mt-6 hidden lg:block"><Description item={item} /></div>
        </div>

        <div className="space-y-5">
          <div>
            {item.status !== "available" && <p className="mb-3 inline-block rounded-md bg-ink px-3 py-1 text-sm font-bold text-page">{item.status === "sold" ? "Sold" : "Removed by the site admins"}</p>}
            <div className="flex items-start justify-between gap-3">
              <h1 className="min-w-0 break-words text-2xl leading-tight sm:text-3xl">{item.title}</h1>
              {!mine && <SaveButton id={item.id} title={item.title} className="shrink-0" />}
            </div>
            <p className="mt-3 text-3xl font-extrabold tabular-nums">{priceLabel(item.price)}{item.negotiable && <span className="ml-3 text-base font-medium text-muted">negotiable</span>}</p>
          </div>

          {mine ? (
            <div className="card p-5">
              <p className="font-semibold">{item.status === "available" ? "Your item is live. Share it with your class or hostel group." : "This is your listing."}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.status === "available" && <ShareButton item={item} primary />}
                {item.status !== "removed" && <Link href={`/sell/${item.id}`} className="btn btn-plain"><Pencil className="h-4 w-4" /> Edit</Link>}
                <Link href="/account" className="btn btn-plain">Manage my items</Link>
              </div>
            </div>
          ) : item.status === "available" && <ContactBox item={item} />}

          <dl className="card divide-y divide-line px-5 text-sm">
            {([
              ["Condition", CONDITIONS[item.condition]],
              ["Category", CATEGORIES[item.category]],
              ["Posted", timeAgo(item.created_at)],
              ["Meet at", item.meetup],
              ["Campus", item.seller.university],
            ] as const).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words text-right font-semibold">{v}</dd></div>
            ))}
          </dl>

          <div className="lg:hidden"><Description item={item} /></div>

          <div className="card p-5">
            <p className="font-bold">{item.seller.full_name}</p>
            <p className="text-sm text-muted">Member since {monthYear(item.seller.created_at)}</p>
            <Link href={`/?seller=${item.seller_id}`} className="link mt-2 inline-block text-sm">See everything this seller has listed</Link>
          </div>

          <div className="flex gap-3 text-sm text-muted">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-good" />
            <p>Meet somewhere busy, check the item, then pay. Never send money before you&apos;ve seen it. {SITE.name} doesn&apos;t handle payments and can&apos;t refund you.</p>
          </div>
          {!mine && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <ShareButton item={item} />
              <button className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted hover:text-ink" onClick={() => setReporting(true)}><Flag className="h-4 w-4" /> Report this item</button>
            </div>
          )}
        </div>
      </div>
      <MoreLikeThis item={item} />
      {reporting && <ReportDialog item={item} onClose={() => setReporting(false)} />}
    </Wrap>
  );
}

/** Opens the phone's share sheet, or copies the link where there isn't one. */
function ShareButton({ item, primary }: { item: Listing; primary?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");
  const share = async () => {
    const url = `${location.origin}/item/${item.id}`;
    try {
      if (navigator.share) return await navigator.share({ title: item.title, text: `${item.title}, ${priceLabel(item.price)} on ${SITE.name}`, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      // Closing the share sheet isn't a failure. Otherwise show the link to copy by hand.
      if (!(e instanceof DOMException && e.name === "AbortError")) setLink(url);
    }
  };
  if (link) return <input readOnly aria-label="Link to this item" value={link} onFocus={(e) => e.target.select()} className="field" />;
  return (
    <button className={`btn ${primary ? "btn-primary" : "btn-plain"}`} onClick={() => void share()}>
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}

function MoreLikeThis({ item }: { item: Listing }) {
  const [items, setItems] = useState<Listing[]>([]);
  useEffect(() => {
    // Extra content: if it fails to load, the page is still complete.
    backend.listListings({ category: item.category }, 0).then((r) => setItems(r.items.filter((i) => i.id !== item.id).slice(0, 4)), () => undefined);
  }, [item.id, item.category]);
  if (!items.length) return null;
  return (
    <section className="mt-14">
      <h2 className="text-xl">More in {CATEGORIES[item.category].toLowerCase()}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{items.map((i) => <ListingCard key={i.id} item={i} />)}</div>
    </section>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">{children}</div>;

function Description({ item }: { item: Listing }) {
  return (
    <section>
      <h2 className="text-lg">Description</h2>
      <p className="mt-2 max-w-prose whitespace-pre-line break-words leading-relaxed">{item.description || "The seller didn't add a description."}</p>
    </section>
  );
}

function ContactBox({ item }: { item: Listing }) {
  const { me, ready } = useAuth();
  const [contact, setContact] = useState<Contact | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!ready) return null;

  if (!me)
    return (
      <div className="card p-5">
        <p className="font-semibold">Sign in to contact the seller</p>
        <p className="mt-1 text-sm text-muted">Phone numbers are only shown to members. It&apos;s free to join.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/login?next=/item/${item.id}`} className="btn btn-primary">Sign in</Link>
          <Link href={`/signup?next=/item/${item.id}`} className="btn btn-plain">Create an account</Link>
        </div>
      </div>
    );

  if (!contact)
    return (
      <div className="space-y-3">
        <button
          className="btn btn-primary w-full !min-h-12 !text-base"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              setContact(await backend.getContact(item.id));
            } catch (e) {
              setError(errorText(e));
            }
            setBusy(false);
          }}
        >
          {busy ? <Spinner /> : <Phone className="h-5 w-5" />} Contact the seller
        </button>
        <ErrorNote>{error}</ErrorNote>
      </div>
    );

  const text = `Hi ${contact.name}, I saw your "${item.title}" for ${priceLabel(item.price)} on ${SITE.name}. Is it still available? ${location.origin}/item/${item.id}`;
  return (
    <div className="card p-5">
      <p className="text-sm text-muted">Contact {contact.name}</p>
      <p className="mt-0.5 select-all text-2xl font-extrabold tabular-nums">{prettyPhone(contact.phone)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {contact.whatsapp && (
          <a className="btn btn-primary flex-1" href={`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
        )}
        <a className={`btn flex-1 ${contact.whatsapp ? "btn-plain" : "btn-primary"}`} href={`tel:+${contact.phone}`}><Phone className="h-4 w-4" /> Call</a>
        <a className="btn btn-plain flex-1" href={`sms:+${contact.phone}`}>Text</a>
      </div>
      {item.meetup && <p className="mt-4 flex gap-2 text-sm text-muted"><MapPin className="h-4 w-4 shrink-0" /> Prefers to meet at: {item.meetup}</p>}
    </div>
  );
}

function ReportDialog({ item, onClose }: { item: Listing; onClose: () => void }) {
  const { me } = useAuth();
  const [reason, setReason] = useState<ReportReason>("scam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <Dialog title="Report this item" onClose={onClose}>
      {!me ? (
        <p><Link className="link" href={`/login?next=/item/${item.id}`}>Sign in</Link> to report an item, so the admins can follow up.</p>
      ) : sent ? (
        <Note>Thanks. The admins will review this item.</Note>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await backend.report(item.id, reason, details.trim());
              setSent(true);
            } catch (err) {
              setError(errorText(err));
            }
            setBusy(false);
          }}
        >
          <label className="block"><span className="label">What&apos;s wrong?</span>
            <select className="field" value={reason} onChange={(e) => setReason(e.target.value as ReportReason)}>
              {Object.entries(REPORT_REASONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="block"><span className="label">Details (optional)</span>
            <textarea className="field" rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner />} Send report</button>
        </form>
      )}
    </Dialog>
  );
}
