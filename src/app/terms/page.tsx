import type { Metadata } from "next";
import PolicyPage from "@/components/PolicyPage";
import { POLICY_UPDATED, TERMS } from "@/content/policies";

export const metadata: Metadata = { title: TERMS.title };

export default function Page() {
  return <PolicyPage {...TERMS} updated={POLICY_UPDATED} />;
}
