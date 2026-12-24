import type { Metadata } from "next";
import ListingDetail from "@/components/ListingDetail";
import { priceLabel } from "@/lib/format";
import { createAnonClient, isSupabaseConfigured, publicPhotoUrl } from "@/lib/supabase";

/** Gives shared links (WhatsApp, for example) the item's title, price and photo. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!isSupabaseConfigured || !/^[0-9a-f-]{36}$/i.test(id)) return { title: "Item for sale" };
  const { data } = await createAnonClient().from("listings").select("title,price,description,photos").eq("id", id).maybeSingle();
  if (!data) return { title: "Item not available" };
  const title = `${data.title}, ${priceLabel(Number(data.price))}`;
  const description = data.description.slice(0, 160) || "For sale by a student.";
  return { title, description, openGraph: { title, description, images: data.photos.slice(0, 1).map(publicPhotoUrl) } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  // The key starts the page afresh when moving from one item to another.
  return <ListingDetail key={(await params).id} />;
}
