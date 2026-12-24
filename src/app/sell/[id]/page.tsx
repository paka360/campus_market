import type { Metadata } from "next";
import { EditListing } from "@/components/ListingForm";

export const metadata: Metadata = { title: "Edit item", robots: { index: false } };

export default function Page() {
  return <EditListing />;
}
