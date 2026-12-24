import type { Metadata } from "next";
import { NewListing } from "@/components/ListingForm";

export const metadata: Metadata = { title: "Sell an item" };

export default function Page() {
  return <NewListing />;
}
