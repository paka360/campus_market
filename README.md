# Campus Market

A noticeboard where university students buy and sell. Sellers list items with photos and a price, buyers browse and contact them by phone or WhatsApp. **No payments happen on the site.**

Built from the Rami's web app: Next.js 16, React 19, TypeScript, Tailwind CSS v4 and Supabase. The menu, cart, checkout, Paystack, SMS and delivery code has been removed.

## Try it on your computer

```bash
npm install
npm run dev     # http://localhost:3000
```

Without Supabase it runs in **preview mode**: accounts and items stay in your own browser, and the sign-in page has sample seller, buyer and admin accounts.

## Put it online

Use a **new** Supabase project and a **new** Vercel project. Don't reuse the Rami's ones.

1. **Database.** In Supabase, open SQL Editor, paste all of `supabase/schema.sql` and choose Run.
2. **Keys.** On Vercel, add these two environment variables from Supabase's Project Settings. No secret key is needed.
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. **Site address.** In Supabase, Authentication → URL Configuration: set Site URL to your site's address, and add `https://YOUR-SITE/**` under Redirect URLs.
4. **Email.** Supabase's built-in email sender only delivers to your own team, so students won't get their confirmation emails. Do one of these:
   - Best: Authentication → Emails → SMTP Settings, and connect an email service.
   - For a quick test: Authentication → Sign In / Providers → Email, and turn off "Confirm email". Anyone can then sign up with an address that isn't theirs, and password reset emails still won't arrive.
5. **Make yourself admin.** Sign up on the site, then run this in SQL Editor with your email:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
   Sign in and open `/admin` to see reported items, remove items and block sellers.

## Common changes

| Change | Where |
|---|---|
| Site name, tagline, contact email, list of universities | `src/lib/site.ts` |
| Colours, light and dark | top of `src/app/globals.css` |
| Rules, safety tips, privacy wording | `src/content/policies.ts` (a draft: read it before launch) |
| Categories | `src/lib/types.ts`, plus the `category` check in `supabase/schema.sql` |
| Only allow university emails | run the SQL below, and keep "Confirm email" on |

```sql
update public.app_settings set allowed_email_domains = array['uds.edu.gh'];  -- subdomains count too
```

## How it fits together

- `src/lib/backend/` has everything the pages can do, written twice: `supabase.ts` (live) and `demo.ts` (preview mode).
- `supabase/schema.sql` holds the security rules, which the database enforces whatever the browser sends. Phone numbers are in a private table and are released one listing at a time to signed-in members, up to 30 listings a day each.
- Photos are shrunk in the browser before upload, which also removes their location data.
