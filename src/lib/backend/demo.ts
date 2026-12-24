/**
 * Preview mode: used until Supabase is connected. Accounts, items and photos stay in this
 * browser only, so nobody else can see them. Never collect real accounts this way.
 */
import type { Listing, ListingInput, Me, Person, Report } from "@/lib/types";
import { SAMPLE_LISTINGS, SAMPLE_USERS } from "./samples";
import { PAGE_SIZE, type Backend } from "./types";

export interface DemoUser extends Omit<Me, "is_admin"> {
  passwordHash: string;
  is_admin?: boolean;
}
export type DemoListing = Omit<Listing, "seller">;
interface State {
  users: DemoUser[];
  listings: DemoListing[];
  saved: Record<string, string[]>;
  reports: (Omit<Report, "listing" | "seller"> & { reporter_id: string })[];
  session: string | null;
}

const KEY = "campus-market:preview";
let memory: State | null = null;
const listeners = new Set<() => void>();

function load(): State {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (memory = JSON.parse(raw) as State);
  } catch {}
  return (memory = { users: structuredClone(SAMPLE_USERS), listings: structuredClone(SAMPLE_LISTINGS), saved: {}, reports: [], session: null });
}
function save(next: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") throw new Error("This browser's preview storage is full. Use fewer photos or delete an item.");
    // Storage is switched off: keep going in memory.
  }
  memory = next;
}
/** Runs a change on a copy, so a failed save leaves nothing half done. */
function change<T>(fn: (s: State) => T): T {
  const next = structuredClone(load());
  const out = fn(next);
  save(next);
  return out;
}

const hash = async (password: string) => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`campus-market:${password}`));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
};
const toDataUrl = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(r.result as string);
    r.onerror = () => fail(new Error("That photo couldn't be read."));
    r.readAsDataURL(blob);
  });

const person = ({ id, full_name, university, created_at, is_blocked }: DemoUser): Person => ({ id, full_name, university, created_at, is_blocked });
const current = (s: State) => {
  const me = s.users.find((u) => u.id === s.session);
  if (!me) throw new Error("Please sign in first.");
  return me;
};
const admin = (s: State) => {
  if (!current(s).is_admin) throw new Error("Only admins can do that.");
};
const full = (s: State, l: DemoListing): Listing => ({ ...l, seller: person(s.users.find((u) => u.id === l.seller_id)!) });
const own = (s: State, id: string) => {
  const me = current(s);
  const l = s.listings.find((x) => x.id === id);
  if (!l || (l.seller_id !== me.id && !me.is_admin) || (l.status === "removed" && !me.is_admin)) throw new Error("You don't have permission to do that.");
  return l;
};
const newestFirst = (a: DemoListing, b: DemoListing) => b.created_at.localeCompare(a.created_at);
const announce = () => listeners.forEach((l) => l());

export const demoBackend: Backend = {
  live: false,
  photoUrl: (path) => path,

  async getMe() {
    const s = load();
    const me = s.users.find((u) => u.id === s.session);
    if (!me) return null;
    const { passwordHash: _hidden, ...rest } = me;
    return { ...rest, is_admin: me.is_admin === true };
  },
  onAuthChange(cb) {
    listeners.add(cb);
    return () => void listeners.delete(cb);
  },
  allowedEmailDomains: async () => [],
  async signUp({ password, ...input }) {
    const passwordHash = await hash(password);
    change((s) => {
      if (s.users.some((u) => u.email === input.email)) throw new Error("There's already an account with that email. Sign in instead.");
      const id = crypto.randomUUID();
      s.users.push({ ...input, id, passwordHash, is_blocked: false, created_at: new Date().toISOString() });
      s.session = id;
    });
    announce();
    return { needsConfirmation: false };
  },
  async signIn(email, password) {
    const passwordHash = await hash(password);
    change((s) => {
      const user = s.users.find((u) => u.email === email && u.passwordHash === passwordHash);
      if (!user) throw new Error("That email and password don't match. Check them and try again.");
      s.session = user.id;
    });
    announce();
  },
  async signOut() {
    change((s) => void (s.session = null));
    announce();
  },
  async requestPasswordReset() {
    throw new Error("Password emails work once the site is connected to Supabase.");
  },
  async updatePassword(password) {
    const passwordHash = await hash(password);
    change((s) => void (current(s).passwordHash = passwordHash));
  },
  async updateMe(patch) {
    change((s) => void Object.assign(current(s), patch));
    announce();
  },
  async deleteAccount() {
    change((s) => {
      const { id } = current(s);
      s.users = s.users.filter((u) => u.id !== id);
      s.listings = s.listings.filter((l) => l.seller_id !== id);
      s.session = null;
    });
    announce();
  },

  async listListings(f, offset) {
    const s = load();
    const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    const found = s.listings
      .filter((l) => l.status === "available")
      .map((l) => full(s, l))
      .filter(
        (l) =>
          !l.seller.is_blocked &&
          words.every((w) => `${l.title} ${l.description}`.toLowerCase().includes(w)) &&
          (!f.category || l.category === f.category) &&
          (!f.condition || l.condition === f.condition) &&
          (!f.university || l.seller.university === f.university) &&
          (!f.seller || l.seller_id === f.seller) &&
          (f.min === undefined || l.price >= f.min) &&
          (f.max === undefined || l.price <= f.max),
      )
      .sort((a, b) => (f.sort === "cheap" ? a.price - b.price : f.sort === "pricey" ? b.price - a.price : 0) || newestFirst(a, b));
    return { items: found.slice(offset, offset + PAGE_SIZE), total: found.length };
  },
  async getListing(id) {
    const s = load();
    const l = s.listings.find((x) => x.id === id);
    if (!l) return null;
    const item = full(s, l);
    const me = s.users.find((u) => u.id === s.session);
    const hidden = l.status === "removed" || item.seller.is_blocked;
    return hidden && me?.id !== l.seller_id && !me?.is_admin ? null : item;
  },
  async myListings() {
    const s = load();
    const me = current(s);
    return s.listings.filter((l) => l.seller_id === me.id).sort(newestFirst).map((l) => full(s, l));
  },
  async createListing(input: ListingInput, photos) {
    const urls = await Promise.all(photos.map(toDataUrl));
    return change((s) => {
      const me = current(s);
      if (me.role !== "seller" || !me.phone || me.is_blocked) throw new Error("You need a seller account to list an item.");
      const id = crypto.randomUUID();
      s.listings.push({ ...input, id, seller_id: me.id, photos: urls, status: "available", created_at: new Date().toISOString() });
      return id;
    });
  },
  async updateListing(id, input, photos) {
    const urls = await Promise.all(photos.map((p) => (typeof p === "string" ? p : toDataUrl(p))));
    change((s) => void Object.assign(own(s, id), input, { photos: urls }));
  },
  async setStatus(id, status) {
    change((s) => {
      if (status === "removed") admin(s);
      own(s, id).status = status;
    });
  },
  async deleteListing(id) {
    change((s) => {
      own(s, id);
      s.listings = s.listings.filter((l) => l.id !== id);
    });
  },

  async getContact(listingId) {
    const s = load();
    if (current(s).is_blocked) throw new Error("This account has been blocked by the site admins.");
    const l = s.listings.find((x) => x.id === listingId && x.status === "available");
    const seller = l && s.users.find((u) => u.id === l.seller_id);
    if (!seller?.phone) throw new Error("This item is no longer available.");
    return { name: seller.full_name, phone: seller.phone, whatsapp: seller.whatsapp };
  },
  async savedListings() {
    const s = load();
    return (s.saved[current(s).id] ?? [])
      .map((id) => s.listings.find((l) => l.id === id))
      .filter((l): l is DemoListing => !!l && l.status !== "removed")
      .map((l) => full(s, l));
  },
  async setSaved(listingId, saved) {
    change((s) => {
      const { id } = current(s);
      const rest = (s.saved[id] ?? []).filter((x) => x !== listingId);
      s.saved[id] = saved ? [listingId, ...rest] : rest;
    });
  },
  async report(listingId, reason, details) {
    change((s) => {
      const me = current(s);
      const l = s.listings.find((x) => x.id === listingId);
      if (!l) throw new Error("This item is no longer available.");
      if (s.reports.some((r) => r.listing_id === listingId && r.reporter_id === me.id)) throw new Error("You've already reported this item. The admins will look at it.");
      s.reports.unshift({
        id: crypto.randomUUID(), listing_id: l.id, seller_id: l.seller_id, listing_title: l.title,
        reporter_id: me.id, reason, details, resolved: false, created_at: new Date().toISOString(),
      });
    });
  },

  async listReports() {
    const s = load();
    admin(s);
    return s.reports
      .map((r) => ({
        ...r,
        listing: s.listings.find((l) => l.id === r.listing_id) ?? null,
        seller: s.users.find((u) => u.id === r.seller_id) ?? null,
      }))
      .sort((a, b) => Number(a.resolved) - Number(b.resolved));
  },
  async resolveReport(id) {
    change((s) => {
      admin(s);
      const r = s.reports.find((x) => x.id === id);
      if (r) r.resolved = true;
    });
  },
  async setBlocked(userId, blocked) {
    change((s) => {
      admin(s);
      const u = s.users.find((x) => x.id === userId);
      if (u) u.is_blocked = blocked;
    });
  },
};
