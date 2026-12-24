"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import type { Me } from "@/lib/types";
import { PageLoading } from "./ui";

/** Sends signed-out visitors to the sign-in page, then back here. The database enforces the real rules. */
export default function RequireUser({ children }: { children: (me: Me) => React.ReactNode }) {
  const { me, ready } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (me) wasSignedIn.current = true;
    // Someone who has just signed out goes home, not to the sign-in page.
    else if (ready) router.replace(wasSignedIn.current ? "/" : `/login?next=${encodeURIComponent(path)}`);
  }, [ready, me, router, path]);
  return me ? <>{children(me)}</> : <PageLoading />;
}
