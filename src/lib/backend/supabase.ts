import { PHOTO_BUCKET, getSupabase, publicPhotoUrl } from "@/lib/supabase";
import type { Listing, Me, Report } from "@/lib/types";
import { PAGE_SIZE, type Backend } from "./types";

const LISTING = "id,seller_id,title,description,price,negotiable,category,condition,meetup,photos,status,created_at,seller:profiles!listings_seller_id_fkey!inner(id,full_name,university,created_at,is_blocked)";

const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "That email and password don't match. Check them and try again."],
  [/email not confirmed/i, "Confirm your email first: open the link we sent you, then sign in."],
  [/already registered/i, "There's already an account with that email. Sign in instead."],
  [/rate limit|too many requests|security purposes/i, "Too many tries. Wait a few minutes and try again."],
  [/EMAIL_DOMAIN|database error saving new user/i, "We couldn't create that account. Check that you're using your university email."],
  [/same.*password|different from the old/i, "Choose a password you haven't used here before."],
  [/CONTACT_LIMIT/, "You've opened 30 sellers' contacts today. Try again tomorrow."],
  [/ACCOUNT_BLOCKED/, "This account has been blocked by the site admins."],
  [/LISTING_NOT_AVAILABLE/, "This item is no longer available."],
  [/reports_listing_id_reporter_id_key/, "You've already reported this item. The admins will look at it."],
  [/row-level security/i, "You don't have permission to do that. Sign in again and check your account type."],
  [/failed to fetch|network/i, "No connection. Check your internet and try again."],
];

function fail(error: { message: string } | null): void {
  if (!error) return;
  const known = MESSAGES.find(([re]) => re.test(error.message));
  if (!known) console.error(error);
  throw new Error(known ? known[1] : "Something went wrong. Please try again.");
}

const db = () => getSupabase();
const toListing = (row: unknown) => {
  const l = row as Listing;
  return { ...l, price: Number(l.price) };
};

async function userId(): Promise<string> {
  const { data } = await db().auth.getSession();
  if (!data.session) throw new Error("Please sign in first.");
  return data.session.user.id;
}

async function upload(files: Blob[]): Promise<string[]> {
  const uid = await userId();
  const paths: string[] = [];
  try {
    for (const file of files) {
      const path = `${uid}/${crypto.randomUUID()}.jpg`;
      const { error } = await db().storage.from(PHOTO_BUCKET).upload(path, file, { contentType: "image/jpeg", cacheControl: "31536000" });
      fail(error);
      paths.push(path);
    }
  } catch (e) {
    await removePhotos(paths);
    throw e;
  }
  return paths;
}

/** Best effort: a leftover file is harmless, a failed page isn't. */
async function removePhotos(paths: string[]) {
  if (paths.length) await db().storage.from(PHOTO_BUCKET).remove(paths).catch(() => undefined);
}

export const supabaseBackend: Backend = {
  live: true,
  photoUrl: publicPhotoUrl,

  async getMe() {
    const { data } = await db().auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const [profile, contact, admin] = await Promise.all([
      db().from("profiles").select("*").eq("id", user.id).maybeSingle(),
      db().from("contacts").select("phone,whatsapp").eq("user_id", user.id).maybeSingle(),
      db().rpc("is_admin"),
    ]);
    fail(profile.error ?? contact.error ?? admin.error);
    if (!profile.data) {
      // The account was deleted elsewhere: drop the stale session.
      await db().auth.signOut({ scope: "local" });
      return null;
    }
    return {
      ...profile.data,
      email: user.email ?? "",
      phone: contact.data?.phone ?? null,
      whatsapp: contact.data?.whatsapp ?? null,
      is_admin: admin.data === true,
    } as Me;
  },
  onAuthChange(cb) {
    // Deferred: calling Supabase inside its own auth callback can deadlock.
    const { data } = db().auth.onAuthStateChange((event) => {
      if (event !== "TOKEN_REFRESHED") setTimeout(cb, 0);
    });
    return () => data.subscription.unsubscribe();
  },
  async allowedEmailDomains() {
    const { data } = await db().from("app_settings").select("allowed_email_domains").maybeSingle();
    return data?.allowed_email_domains ?? [];
  },
  async signUp({ email, password, ...profile }) {
    const { data, error } = await db().auth.signUp({ email, password, options: { data: profile, emailRedirectTo: `${location.origin}/account` } });
    fail(error);
    // With email confirmation on, Supabase answers an existing address with an empty identity list.
    if (data.user && data.user.identities?.length === 0) fail({ message: "already registered" });
    return { needsConfirmation: !data.session };
  },
  async signIn(email, password) {
    fail((await db().auth.signInWithPassword({ email, password })).error);
  },
  async signOut() {
    await db().auth.signOut({ scope: "local" });
  },
  async requestPasswordReset(email) {
    fail((await db().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset` })).error);
  },
  async updatePassword(password) {
    fail((await db().auth.updateUser({ password })).error);
  },
  async updateMe({ phone, whatsapp, ...profile }) {
    const uid = await userId();
    // Contact first: a seller account needs a number before it can list anything.
    if (phone !== undefined) {
      const { data, error } = await db().from("contacts").update({ phone, whatsapp: whatsapp ?? null }).eq("user_id", uid).select("user_id");
      fail(error);
      if (!data?.length) fail((await db().from("contacts").insert({ user_id: uid, phone, whatsapp: whatsapp ?? null })).error);
    }
    if (Object.keys(profile).length) fail((await db().from("profiles").update(profile).eq("id", uid)).error);
  },
  async deleteAccount() {
    const mine = await this.myListings();
    fail((await db().storage.from(PHOTO_BUCKET).remove(mine.flatMap((l) => l.photos).concat("none"))).error);
    fail((await db().rpc("delete_my_account")).error);
    await db().auth.signOut({ scope: "local" });
  },

  async listListings(f, offset) {
    let query = db().from("listings").select(LISTING, { count: "exact" }).eq("status", "available").eq("seller.is_blocked", false);
    for (const word of (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)) {
      query = query.ilike("search_text", `%${word.replace(/[\\%_*]/g, "")}%`);
    }
    if (f.category) query = query.eq("category", f.category);
    if (f.condition) query = query.eq("condition", f.condition);
    if (f.university) query = query.eq("seller.university", f.university);
    if (f.seller) query = query.eq("seller_id", f.seller);
    if (f.min !== undefined) query = query.gte("price", f.min);
    if (f.max !== undefined) query = query.lte("price", f.max);
    if (f.sort === "cheap" || f.sort === "pricey") query = query.order("price", { ascending: f.sort === "cheap" });
    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + PAGE_SIZE - 1);
    fail(error);
    return { items: (data ?? []).map(toListing), total: count ?? 0 };
  },
  async getListing(id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await db().from("listings").select(LISTING).eq("id", id).maybeSingle();
    fail(error);
    return data ? toListing(data) : null;
  },
  async myListings() {
    const { data, error } = await db().from("listings").select(LISTING).eq("seller_id", await userId()).order("created_at", { ascending: false });
    fail(error);
    return (data ?? []).map(toListing);
  },
  async createListing(input, photos) {
    const paths = await upload(photos);
    const { data, error } = await db().from("listings").insert({ ...input, photos: paths }).select("id").single();
    if (error) await removePhotos(paths);
    fail(error);
    return data!.id as string;
  },
  async updateListing(id, input, photos) {
    const before = await this.getListing(id);
    const added = await upload(photos.filter((p): p is Blob => typeof p !== "string"));
    const queue = [...added];
    const paths = photos.map((p) => (typeof p === "string" ? p : queue.shift()!));
    const { data, error } = await db().from("listings").update({ ...input, photos: paths }).eq("id", id).select("id");
    if (error || !data?.length) {
      await removePhotos(added);
      fail(error ?? { message: "row-level security" });
    }
    await removePhotos((before?.photos ?? []).filter((p) => !paths.includes(p)));
  },
  async setStatus(id, status) {
    const { data, error } = await db().from("listings").update({ status }).eq("id", id).select("id");
    fail(error ?? (data?.length ? null : { message: "row-level security" }));
  },
  async deleteListing(id) {
    const { data, error } = await db().from("listings").delete().eq("id", id).select("photos");
    fail(error ?? (data?.length ? null : { message: "row-level security" }));
    await removePhotos(data![0].photos);
  },

  async getContact(listingId) {
    const { data, error } = await db().rpc("get_seller_contact", { p_listing: listingId }).single();
    fail(error);
    return data as { name: string; phone: string; whatsapp: string | null };
  },
  async savedListings() {
    const { data, error } = await db().from("saved_listings").select(`listing:listings!inner(${LISTING})`).order("created_at", { ascending: false });
    fail(error);
    return (data ?? []).map((r) => toListing(r.listing));
  },
  async setSaved(listingId, saved) {
    if (saved) {
      const { error } = await db().from("saved_listings").insert({ listing_id: listingId });
      if (error?.code !== "23505") fail(error);
    } else fail((await db().from("saved_listings").delete().eq("listing_id", listingId)).error);
  },
  async report(listingId, reason, details) {
    fail((await db().from("reports").insert({ listing_id: listingId, reason, details })).error);
  },

  async listReports() {
    const { data, error } = await db()
      .from("reports")
      .select("*,listing:listings(status),seller:profiles!reports_seller_id_fkey(full_name,is_blocked)")
      .order("resolved")
      .order("created_at", { ascending: false })
      .limit(200);
    fail(error);
    return (data ?? []) as unknown as Report[];
  },
  async resolveReport(id) {
    fail((await db().from("reports").update({ resolved: true }).eq("id", id)).error);
  },
  async setBlocked(uid, blocked) {
    fail((await db().rpc("admin_set_blocked", { p_user: uid, p_blocked: blocked })).error);
  },
};
