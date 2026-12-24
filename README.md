# Campus Market

A noticeboard where university students buy and sell. Sellers list items with photos and a price, buyers browse and contact them by phone or WhatsApp. **No payments happen on the site.**

Built from the Rami's web app: Next.js 16, React 19, TypeScript, Tailwind CSS v4 and Supabase. The menu, cart, checkout, Paystack, SMS and delivery code has been removed.

## Try it on your computer

```bash
npm install
npm run dev     # http://localhost:3000
```

Without Supabase it runs in **preview mode**: accounts and items stay in your own browser, and the sign-in page has sample seller, buyer and admin accounts.

## Connect the backend

The full walkthrough, with the reason for each step, is in the "Campus Market backend setup guide" doc. In short:

1. Create a **new** Supabase project (not the Rami's one).
2. SQL Editor: paste all of `supabase/schema.sql` and choose Run.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. For testing only, turn off "Confirm email" under Authentication. Supabase's built-in email only reaches your own team.
5. Sign up on the site, then make yourself admin in SQL Editor:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
6. Push to a new GitHub repository, import it in Vercel and add the same two variables there.
7. In Supabase, set the Site URL and Redirect URLs to your live address.
8. Before launch, connect an email service and turn "Confirm email" back on.

## Common changes

| Change | Where |
|---|---|
| Site name, tagline, contact email, list of universities | `src/lib/site.ts` |
| Colours, light and dark | top of `src/app/globals.css` |
| Rules, safety tips, privacy wording | `src/content/policies.ts` (a draft: read it before launch) |
| Categories | `src/lib/types.ts`, plus the `category` check in `supabase/schema.sql` |
| Only allow university emails | run the SQL below, and keep "Confirm email" on |

```sql
update public.app_settings set allowed_email_domains = array['knust.edu.gh'];  -- subdomains count too
```

## How it fits together

- `src/lib/backend/` has everything the pages can do, written twice: `supabase.ts` (live) and `demo.ts` (preview mode).
- `supabase/schema.sql` holds the security rules, which the database enforces whatever the browser sends. Phone numbers are in a private table and are released one listing at a time to signed-in members, up to 30 listings a day each.
- Photos are shrunk in the browser before upload, which also removes their location data.
