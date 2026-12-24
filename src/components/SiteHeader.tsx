"use client";

import Link from "next/link";
import { Plus, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import ThemeToggle from "./ThemeToggle";
import { Logo } from "./ui";

export default function SiteHeader() {
  const { me, ready } = useAuth();
  return (
    <>
      {!backend.live && (
        <p className="bg-mark px-4 py-2 text-center text-sm font-medium text-[#141a2e]">
          Preview mode: accounts and items are saved only in this browser. Connect Supabase before you share the site.
        </p>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          <Logo />
          <nav className="flex shrink-0 items-center sm:gap-2" aria-label="Main">
            <Link href="/" className="hidden rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-sunken md:block">Browse</Link>
            <Link href="/help" className="hidden rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-sunken md:block">How it works</Link>
            {me?.is_admin && <Link href="/admin" className="hidden rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-sunken sm:block">Admin</Link>}
            <ThemeToggle />
            {ready && (
              <Link href={me ? "/account" : "/login"} aria-label={me ? "My account" : "Sign in"} className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold hover:bg-sunken sm:px-2">
                <User className="h-5 w-5 sm:h-4 sm:w-4" /> <span className="hidden sm:inline">{me ? "My account" : "Sign in"}</span>
              </Link>
            )}
            <Link href="/sell" className="btn btn-primary ml-1 !px-3 sm:ml-0 sm:!px-5" aria-label="Sell an item"><Plus className="h-4 w-4" /> <span>Sell<span className="hidden sm:inline"> an item</span></span></Link>
          </nav>
        </div>
      </header>
    </>
  );
}
