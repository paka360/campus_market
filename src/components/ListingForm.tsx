"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { errorText, useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { MAX_PHOTOS, shrinkPhoto } from "@/lib/image";
import { CATEGORIES, CONDITIONS, type Category, type Condition, type Listing, type Me } from "@/lib/types";
import { useAction } from "./AuthForms";
import { ContactFields, emptyContact, readContact } from "./ContactFields";
import RequireUser from "./RequireUser";
import { Empty, ErrorNote, PageLoading, Spinner } from "./ui";

export function NewListing() {
  return <RequireUser>{(me) => (me.is_blocked ? <Blocked /> : me.role === "seller" && me.phone ? <Form /> : <BecomeSeller me={me} />)}</RequireUser>;
}

export function EditListing() {
  return <RequireUser>{(me) => <Edit me={me} />}</RequireUser>;
}

const Page = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="mb-6 text-3xl">{title}</h1>{children}</div>
);
const Blocked = () => <Page title="Sell an item"><Empty title="This account can't list items">The site admins have blocked it.</Empty></Page>;

function BecomeSeller({ me }: { me: Me }) {
  const { refresh } = useAuth();
  const [contact, setContact] = useState({ ...emptyContact, phone: me.phone ?? "" });
  const { busy, error, run } = useAction();
  return (
    <Page title="Start selling">
      <form className="card space-y-5 p-6" onSubmit={(e) => { e.preventDefault(); void run(async () => { await backend.updateMe({ ...readContact(contact), role: "seller" }); await refresh(); }); }}>
        <p>You have a buyer account. Add a phone number to switch on selling. You can still buy and keep your saved items.</p>
        <ContactFields value={contact} onChange={setContact} />
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner />} Switch on selling</button>
      </form>
    </Page>
  );
}

function Edit({ me }: { me: Me }) {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null | undefined>();
  const [error, setError] = useState("");
  useEffect(() => void backend.getListing(id).then(setItem, (e) => setError(errorText(e))), [id]);
  if (error) return <Page title="Edit item"><ErrorNote>{error}</ErrorNote></Page>;
  if (item === undefined) return <PageLoading />;
  if (!item || item.seller_id !== me.id || item.status === "removed")
    return <Page title="Edit item"><Empty title="You can't edit this item"><Link className="link" href="/account">Go to my items</Link></Empty></Page>;
  return <Form item={item} />;
}

type Pic = { key: string; url: string; value: string | Blob };

function Form({ item }: { item?: Listing }) {
  const router = useRouter();
  const [title, setTitle] = useState(item?.title ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [negotiable, setNegotiable] = useState(item?.negotiable ?? false);
  const [category, setCategory] = useState<Category | "">(item?.category ?? "");
  const [condition, setCondition] = useState<Condition | "">(item?.condition ?? "");
  const [meetup, setMeetup] = useState(item?.meetup ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [pics, setPics] = useState<Pic[]>(() => (item?.photos ?? []).map((p) => ({ key: p, url: backend.photoUrl(p), value: p })));
  const [reading, setReading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const { busy, error, run } = useAction();

  // Free the temporary preview pictures when the form closes.
  const made = useRef<string[]>([]);
  useEffect(() => () => made.current.forEach(URL.revokeObjectURL), []);

  const addPhotos = async (files: File[]) => {
    setPhotoError("");
    setReading(true);
    const room = MAX_PHOTOS - pics.length;
    for (const file of files.slice(0, room)) {
      try {
        const blob = await shrinkPhoto(file);
        const url = URL.createObjectURL(blob);
        made.current.push(url);
        setPics((prev) => [...prev, { key: url, url, value: blob }]);
      } catch (e) {
        setPhotoError(errorText(e));
      }
    }
    if (files.length > room) setPhotoError(`You can add up to ${MAX_PHOTOS} photos, so we kept the first ${room} you picked.`);
    setReading(false);
  };

  return (
    <Page title={item ? "Edit item" : "Sell an item"}>
      <form
        className="card space-y-5 p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const input = { title: title.trim(), price: Math.round(Number(price) * 100) / 100, negotiable, category: category as Category, condition: condition as Condition, meetup: meetup.trim(), description: description.trim() };
            if (input.title.length < 3) throw new Error("Give the item a title of at least 3 characters.");
            if (item) await backend.updateListing(item.id, input, pics.map((p) => p.value));
            const id = item?.id ?? (await backend.createListing(input, pics.map((p) => p.value as Blob)));
            router.push(`/item/${id}`);
          });
        }}
      >
        <div>
          <p className="label">Photos</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {pics.map((p, i) => (
              <div key={p.key} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-lg border border-line object-cover" />
                {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded bg-ink px-1.5 py-0.5 text-xs font-bold text-page">Main</span>}
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPics(pics.filter((x) => x !== p))} className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center"><span className="rounded-full bg-ink p-1 text-page"><X className="h-3.5 w-3.5" /></span></button>
              </div>
            ))}
            {pics.length < MAX_PHOTOS && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-sm font-semibold text-link hover:bg-sunken has-focus-visible:outline-3 has-focus-visible:outline-mark">
                {reading ? <Spinner /> : <ImagePlus className="h-6 w-6" />} Add photos
                <input type="file" accept="image/*" multiple className="sr-only" disabled={reading} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void addPhotos(files); }} />
              </label>
            )}
          </div>
          <p className="hint">Up to {MAX_PHOTOS}. Items with photos get more replies. The first one is the main photo.</p>
          <div className="mt-2 empty:hidden"><ErrorNote>{photoError}</ErrorNote></div>
        </div>
        <label className="block"><span className="label">Title</span>
          <input className="field" required minLength={3} maxLength={80} placeholder="Casio fx-991 calculator" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div>
          <label className="block"><span className="label">Price (GH₵)</span>
            <input className="field" type="number" inputMode="decimal" required min={0} max={1000000} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            <span className="hint block">Enter 0 if you&apos;re giving it away.</span>
          </label>
          <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[var(--brand)]" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} /> The price is negotiable
          </label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block"><span className="label">Category</span>
            <select className="field" required value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              <option value="" disabled>Choose one</option>
              {Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="block"><span className="label">Condition</span>
            <select className="field" required value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
              <option value="" disabled>Choose one</option>
              {Object.entries(CONDITIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        <label className="block"><span className="label">Description</span>
          <textarea className="field" rows={5} maxLength={2000} placeholder="How old is it, does everything work, and why are you selling?" value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label className="block"><span className="label">Where can you meet? (optional)</span>
          <input className="field" maxLength={80} placeholder="Library entrance" value={meetup} onChange={(e) => setMeetup(e.target.value)} />
          <span className="hint block">Everyone can see this. Name a public spot, not your room number.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary w-full !min-h-12 !text-base" disabled={busy || reading}>{busy && <Spinner />} {item ? "Save changes" : "List item for sale"}</button>
      </form>
    </Page>
  );
}
