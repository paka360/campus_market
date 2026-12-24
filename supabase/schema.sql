-- =====================================================================
-- Student marketplace: database, security rules and photo storage.
-- Run once in a NEW Supabase project: SQL Editor → paste → Run.
-- Safe to run again after an update.
--
-- How the privacy works: names and listings are public, but phone numbers
-- live in public.contacts, which only the owner can read. Buyers get a
-- seller's number one listing at a time through get_seller_contact().
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------- Tables ----------
create table if not exists public.app_settings (
  id                    boolean primary key default true check (id),
  -- Empty = any email can register. Example: array['uds.edu.gh','st.knust.edu.gh']
  allowed_email_domains text[] not null default '{}'
);
insert into public.app_settings (id) values (true) on conflict do nothing;

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 2 and 60),
  role        text not null default 'buyer' check (role in ('buyer', 'seller')),
  university  text not null default '' check (char_length(university) <= 80),
  is_blocked  boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.contacts (
  user_id   uuid primary key references public.profiles (id) on delete cascade,
  phone     text not null check (phone ~ '^[1-9][0-9]{7,14}$'),
  whatsapp  text check (whatsapp ~ '^[1-9][0-9]{7,14}$')
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Photos must sit in the seller's own storage folder, five at most.
create or replace function public.photos_ok(p text[], owner uuid) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(p) <= 5
     and not exists (select 1 from unnest(p) x where x is null or x !~ ('^' || owner::text || '/[A-Za-z0-9_-]+\.(jpg|webp|png)$'));
$$;

create table if not exists public.listings (
  id           uuid primary key default gen_random_uuid(),
  seller_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 80),
  description  text not null default '' check (char_length(description) <= 2000),
  price        numeric(10, 2) not null check (price >= 0),
  negotiable   boolean not null default false,
  category     text not null check (category in ('books','electronics','phones','furniture','hostel','clothing','transport','sports','other')),
  condition    text not null check (condition in ('new','like-new','good','fair')),
  meetup       text not null default '' check (char_length(meetup) <= 80),
  photos       text[] not null default '{}',
  status       text not null default 'available' check (status in ('available', 'sold', 'removed')),
  search_text  text generated always as (lower(title || ' ' || description)) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint listings_photos_ok check (public.photos_ok(photos, seller_id))
);
create index if not exists listings_browse_idx on public.listings (status, created_at desc);
create index if not exists listings_seller_idx on public.listings (seller_id);
create index if not exists listings_search_idx on public.listings using gin (search_text extensions.gin_trgm_ops);

create table if not exists public.saved_listings (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  listing_id  uuid not null references public.listings (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid references public.listings (id) on delete set null,
  seller_id      uuid references public.profiles (id) on delete set null,
  listing_title  text not null default '',
  reporter_id    uuid default auth.uid() references public.profiles (id) on delete set null,
  reason         text not null check (reason in ('scam','prohibited','wrong-info','offensive','other')),
  details        text not null default '' check (char_length(details) <= 500),
  resolved       boolean not null default false,
  created_at     timestamptz not null default now(),
  unique (listing_id, reporter_id)
);

create table if not exists public.contact_reveals (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  listing_id   uuid not null references public.listings (id) on delete cascade,
  revealed_at  timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- ---------- Helper functions ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create or replace function public.is_blocked(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_blocked from public.profiles where id = p_user), false);
$$;

-- A seller account that isn't blocked and has a phone number buyers can reach.
create or replace function public.can_sell() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.contacts c on c.user_id = p.id
    where p.id = (select auth.uid()) and p.role = 'seller' and not p.is_blocked);
$$;

-- ---------- New accounts ----------
create or replace function public.check_email_domain() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  allowed text[] := (select allowed_email_domains from public.app_settings);
  domain  text := lower(split_part(coalesce(new.email, ''), '@', 2));
begin
  if cardinality(allowed) > 0 and not exists (
    select 1 from unnest(allowed) d where domain = lower(d) or right(domain, length(d) + 1) = '.' || lower(d)
  ) then
    raise exception 'EMAIL_DOMAIN_NOT_ALLOWED';
  end if;
  return new;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m        jsonb := coalesce(new.raw_user_meta_data, '{}');
  v_name   text := left(btrim(coalesce(m ->> 'full_name', '')), 60);
  v_phone  text := m ->> 'phone';
  v_wa     text := m ->> 'whatsapp';
  v_has    boolean := coalesce(v_phone ~ '^[1-9][0-9]{7,14}$', false);
begin
  insert into public.profiles (id, full_name, role, university)
  values (
    new.id,
    case when char_length(v_name) >= 2 then v_name else 'Student' end,
    case when m ->> 'role' = 'seller' and v_has then 'seller' else 'buyer' end,
    left(coalesce(m ->> 'university', ''), 80)
  );
  if v_has then
    insert into public.contacts (user_id, phone, whatsapp)
    values (new.id, v_phone, case when v_wa ~ '^[1-9][0-9]{7,14}$' then v_wa end);
  end if;
  return new;
end $$;

drop trigger if exists check_email_domain on auth.users;
create trigger check_email_domain before insert or update of email on auth.users
  for each row execute function public.check_email_domain();
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists touch_listing on public.listings;
create trigger touch_listing before update on public.listings
  for each row execute function public.touch_updated_at();

-- Keep the title and seller on a report, so it still makes sense if the listing is deleted.
create or replace function public.fill_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select title, seller_id into new.listing_title, new.seller_id from public.listings where id = new.listing_id;
  if new.seller_id is null then raise exception 'LISTING_NOT_FOUND'; end if;
  return new;
end $$;
drop trigger if exists fill_report on public.reports;
create trigger fill_report before insert on public.reports
  for each row execute function public.fill_report();

-- ---------- Actions the site calls ----------
-- Seller's number for one listing. Signed-in, unblocked users only, 30 new listings a day,
-- so nobody can copy every student's phone number.
create or replace function public.get_seller_contact(p_listing uuid)
returns table (name text, phone text, whatsapp text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  if public.is_blocked(me) then raise exception 'ACCOUNT_BLOCKED'; end if;
  if not exists (select 1 from public.listings l where l.id = p_listing and l.status = 'available' and not public.is_blocked(l.seller_id)) then
    raise exception 'LISTING_NOT_AVAILABLE';
  end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if not exists (select 1 from public.contact_reveals r where r.user_id = me and r.listing_id = p_listing) then
    if (select count(*) from public.contact_reveals r where r.user_id = me and r.revealed_at > now() - interval '1 day') >= 30 then
      raise exception 'CONTACT_LIMIT';
    end if;
    insert into public.contact_reveals (user_id, listing_id) values (me, p_listing);
  end if;
  return query
    select p.full_name, c.phone, c.whatsapp
    from public.listings l
    join public.profiles p on p.id = l.seller_id
    join public.contacts c on c.user_id = p.id
    where l.id = p_listing;
end $$;

create or replace function public.admin_set_blocked(p_user uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY'; end if;
  update public.profiles set is_blocked = p_blocked where id = p_user;
end $$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'SIGN_IN_REQUIRED'; end if;
  -- A blocked member can't wipe the record and register again with the same email.
  if public.is_blocked(auth.uid()) then raise exception 'ACCOUNT_BLOCKED'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.get_seller_contact(uuid), public.admin_set_blocked(uuid, boolean), public.delete_my_account(),
  public.check_email_domain(), public.handle_new_user(), public.fill_report(), public.can_sell() from public, anon, authenticated;
grant execute on function public.get_seller_contact(uuid), public.admin_set_blocked(uuid, boolean), public.delete_my_account(),
  public.can_sell() to authenticated;
grant execute on function public.is_admin(), public.is_blocked(uuid) to anon, authenticated;

-- ---------- Table access: only the columns the site needs ----------
grant usage on schema public to anon, authenticated;
revoke all on public.app_settings, public.profiles, public.contacts, public.admins, public.listings,
  public.saved_listings, public.reports, public.contact_reveals from anon, authenticated;

grant select on public.app_settings, public.profiles, public.listings to anon, authenticated;
grant update (full_name, role, university) on public.profiles to authenticated;
grant select, insert, update on public.contacts to authenticated;
grant insert (title, description, price, negotiable, category, condition, meetup, photos) on public.listings to authenticated;
grant update (title, description, price, negotiable, category, condition, meetup, photos, status) on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant select, delete on public.saved_listings to authenticated;
grant insert (listing_id) on public.saved_listings to authenticated;
grant select on public.reports to authenticated;
grant insert (listing_id, reason, details) on public.reports to authenticated;
grant update (resolved) on public.reports to authenticated;

-- ---------- Row Level Security ----------
alter table public.app_settings    enable row level security;
alter table public.profiles        enable row level security;
alter table public.contacts        enable row level security;
alter table public.admins          enable row level security;
alter table public.listings        enable row level security;
alter table public.saved_listings  enable row level security;
alter table public.reports         enable row level security;
alter table public.contact_reveals enable row level security;

drop policy if exists "settings are public" on public.app_settings;
create policy "settings are public" on public.app_settings for select using (true);

drop policy if exists "names are public" on public.profiles;
create policy "names are public" on public.profiles for select using (true);
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "own contact only" on public.contacts;
create policy "own contact only" on public.contacts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "see listings" on public.listings;
create policy "see listings" on public.listings for select using (
  (status <> 'removed' and not public.is_blocked(seller_id)) or seller_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "sellers add listings" on public.listings;
create policy "sellers add listings" on public.listings for insert to authenticated
  with check (seller_id = (select auth.uid()) and (select public.can_sell()));
drop policy if exists "sellers edit own listings" on public.listings;
create policy "sellers edit own listings" on public.listings for update to authenticated
  using (seller_id = (select auth.uid()) and status <> 'removed')
  with check (seller_id = (select auth.uid()) and status in ('available', 'sold'));
drop policy if exists "sellers delete own listings" on public.listings;
create policy "sellers delete own listings" on public.listings for delete to authenticated
  using (seller_id = (select auth.uid()) and status <> 'removed');
drop policy if exists "admins moderate listings" on public.listings;
create policy "admins moderate listings" on public.listings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "own saved items" on public.saved_listings;
create policy "own saved items" on public.saved_listings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "send reports" on public.reports;
create policy "send reports" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
drop policy if exists "admins read reports" on public.reports;
create policy "admins read reports" on public.reports for select to authenticated using ((select public.is_admin()));
drop policy if exists "admins close reports" on public.reports;
create policy "admins close reports" on public.reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "sellers upload own photos" on storage.objects;
create policy "sellers upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.can_sell()));
drop policy if exists "see own photos" on storage.objects;
create policy "see own photos" on storage.objects for select to authenticated
  using (bucket_id = 'listing-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
drop policy if exists "delete own photos" on storage.objects;
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

-- ---------- Make yourself an admin ----------
-- Sign up on the site first, then run this line with your own email:
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;
