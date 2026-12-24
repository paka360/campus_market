import { Suspense } from "react";
import Browse from "@/components/Browse";
import { PageLoading } from "@/components/ui";

export default function Home() {
  return <Suspense fallback={<PageLoading />}><Browse /></Suspense>;
}
