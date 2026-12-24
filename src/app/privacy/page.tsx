import type { Metadata } from "next";
import PolicyPage from "@/components/PolicyPage";
import { POLICY_UPDATED, PRIVACY } from "@/content/policies";

export const metadata: Metadata = { title: PRIVACY.title };

export default function Page() {
  return <PolicyPage {...PRIVACY} updated={POLICY_UPDATED} />;
}
