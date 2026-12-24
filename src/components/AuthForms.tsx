"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Eye, EyeOff, ShoppingBag, Tag } from "lucide-react";
import { errorText, safeNext, useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { SAMPLE_PASSWORD } from "@/lib/backend/samples";
import { UNIVERSITIES } from "@/lib/site";
import type { Role } from "@/lib/types";
import { ContactFields, emptyContact, readContact } from "./ContactFields";
import { ErrorNote, Note, Spinner } from "./ui";

const Shell = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mx-auto max-w-lg px-4 py-10"><h1 className="mb-6 text-3xl">{title}</h1>{children}</div>
);

function PasswordInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void; autoComplete: string; minLength?: number }) {
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <input {...rest} className="field !pr-12" type={shown ? "text" : "password"} required value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink">
        {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </span>
  );
}

/** Runs a form action with a busy state and a readable error. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };
  return { busy, error, run };
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { me, ready, refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();

  useEffect(() => {
    if (ready && me) router.replace(next);
  }, [ready, me, next, router]);

  const enter = (mail: string, pass: string) =>
    run(async () => {
      await backend.signIn(mail.trim().toLowerCase(), pass);
      if (!(await refresh())) throw new Error("You're signed in, but your account didn't load. Refresh the page.");
    });

  return (
    <Shell title={forgot ? "Reset your password" : "Sign in"}>
      <form
        className="card space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!forgot) void enter(email, password);
          else void run(async () => {
            await backend.requestPasswordReset(email.trim().toLowerCase());
            setSent(true);
          });
        }}
      >
        <label className="block"><span className="label">Email</span>
          <input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {!forgot && (
          <label className="block"><span className="label">Password</span>
            <PasswordInput autoComplete="current-password" value={password} onChange={setPassword} />
          </label>
        )}
        <ErrorNote>{error}</ErrorNote>
        {sent && <Note>If there&apos;s an account with that email, we&apos;ve sent a link to choose a new password.</Note>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner />} {forgot ? "Email me a link" : "Sign in"}</button>
        <button type="button" className="link min-h-11 text-sm" onClick={() => { setForgot(!forgot); setSent(false); }}>{forgot ? "Back to sign in" : "Forgot your password?"}</button>
      </form>
      <p className="mt-5">New here? <Link className="link" href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></p>

      {!backend.live && (
        <div className="card mt-8 p-5">
          <p className="font-semibold">Try the preview with a sample account</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["seller", "buyer", "admin"] as const).map((r) => (
              <button key={r} className="btn btn-plain" disabled={busy} onClick={() => void enter(`${r}@example.com`, SAMPLE_PASSWORD)}>Sign in as {r}</button>
            ))}
          </div>
        </div>
      )}
    </Shell>
  );
}

const ROLES: { value: Role; title: string; body: string; Icon: typeof Tag }[] = [
  { value: "buyer", title: "Buyer", body: "Browse, save and contact sellers", Icon: ShoppingBag },
  { value: "seller", title: "Seller", body: "List items, and buy too", Icon: Tag },
];

export function SignUpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { me, ready, refresh } = useAuth();
  const [role, setRole] = useState<Role>(next.startsWith("/sell") || params.get("as") === "seller" ? "seller" : "buyer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [university, setUniversity] = useState(UNIVERSITIES[0]);
  const [password, setPassword] = useState("");
  const [contact, setContact] = useState(emptyContact);
  const [domains, setDomains] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const { busy, error, run } = useAction();

  useEffect(() => void backend.allowedEmailDomains().then(setDomains, () => undefined), []);
  useEffect(() => {
    if (ready && me) router.replace(next);
  }, [ready, me, next, router]);

  if (confirm)
    return (
      <Shell title="Check your email">
        <Note>We&apos;ve sent a link to {email.trim()}. Open it to finish creating your account. If it isn&apos;t there in a few minutes, look in spam.</Note>
      </Shell>
    );

  return (
    <Shell title="Create your account">
      <form
        className="card space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const mail = email.trim().toLowerCase();
            const domain = mail.split("@")[1] ?? "";
            if (domains.length && !domains.some((d) => domain === d.toLowerCase() || domain.endsWith(`.${d.toLowerCase()}`)))
              throw new Error(`Use your university email. It should end in ${domains.join(" or ")}.`);
            const numbers = role === "seller" ? readContact(contact) : { phone: null, whatsapp: null };
            const { needsConfirmation } = await backend.signUp({ email: mail, password, full_name: name.trim(), role, university, ...numbers });
            if (needsConfirmation) setConfirm(true);
            else await refresh();
          });
        }}
      >
        <fieldset>
          <legend className="label">I want to join as a</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(({ value, title, body, Icon }) => (
              <label key={value} className="cursor-pointer rounded-lg border-2 border-line p-4 has-checked:border-brand has-checked:bg-sunken has-focus-visible:outline-3 has-focus-visible:outline-mark">
                <input type="radio" name="role" className="sr-only" checked={role === value} onChange={() => setRole(value)} />
                <span className="flex items-center gap-2 font-bold"><Icon className="h-4 w-4 text-link" /> {title}</span>
                <span className="mt-1 block text-sm text-muted">{body}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className="label">Your name</span>
          <input className="field" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <span className="hint block">Other students see this. A first name is fine.</span>
        </label>
        <label className="block"><span className="label">University</span>
          <select className="field" required value={university} onChange={(e) => setUniversity(e.target.value)}>
            {UNIVERSITIES.map((u) => <option key={u}>{u}</option>)}
          </select>
        </label>
        {role === "seller" && <ContactFields value={contact} onChange={setContact} />}
        <label className="block"><span className="label">Email</span>
          <input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <span className="hint block">{domains.length ? `Must end in ${domains.join(" or ")}. ` : ""}Never shown to other members.</span>
        </label>
        <label className="block"><span className="label">Password</span>
          <PasswordInput autoComplete="new-password" minLength={8} value={password} onChange={setPassword} />
          <span className="hint block">At least 8 characters.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner />} Create {role} account</button>
        <p className="text-sm text-muted">By joining you agree to the <Link className="link" href="/terms">rules and terms</Link> and <Link className="link" href="/privacy">privacy notice</Link>.</p>
      </form>
      <p className="mt-5">Already a member? <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
    </Shell>
  );
}

/** Opened from the password email, which signs the person in first. */
export function ResetForm() {
  const { me, ready } = useAuth();
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  if (ready && !me)
    return <Shell title="Choose a new password"><Note>This link has expired or was already used. <Link className="link" href="/login">Ask for a new one</Link> from the sign-in page.</Note></Shell>;
  return (
    <Shell title="Choose a new password">
      {done ? (
        <Note>Your password is changed. <Link className="link" href="/account">Go to my account</Link></Note>
      ) : (
        <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); void run(async () => { await backend.updatePassword(password); setDone(true); }); }}>
          <label className="block"><span className="label">New password</span>
            <PasswordInput autoComplete="new-password" minLength={8} value={password} onChange={setPassword} />
            <span className="hint block">At least 8 characters.</span>
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary w-full" disabled={busy || !ready}>{busy && <Spinner />} Save password</button>
        </form>
      )}
    </Shell>
  );
}
