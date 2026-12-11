-- kyawmyint.com အဖွဲ့ဝင်စနစ် — Supabase SQL Editor ထဲမှာ တစ်ခါတည်း Run ပါ
-- Member system for kyawmyint.com. Paste into Supabase > SQL Editor and run once.

-- 1. Admin (website owner) emails. Change the email if you log in with a different one.
create table if not exists public.admin_emails (email text primary key);
insert into public.admin_emails (email) values ('info@kyawmyint.com') on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_emails where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- 2. Member profiles: status pending / approved / rejected, tier regular / special
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 80),
  contact text check (char_length(contact) <= 120),
  group_pref text check (group_pref in ('Forex','Politics','Both')),
  reason text check (char_length(reason) <= 1500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  tier text not null default 'regular' check (tier in ('regular','special')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (id = auth.uid() or is_admin());

drop policy if exists "own profile create" on public.profiles;
create policy "own profile create" on public.profiles for insert
  with check (id = auth.uid() and status = 'pending' and tier = 'regular');

drop policy if exists "admin update" on public.profiles;
create policy "admin update" on public.profiles for update using (is_admin()) with check (is_admin());

drop policy if exists "admin delete" on public.profiles;
create policy "admin delete" on public.profiles for delete using (is_admin());

-- 3. Members-only posts. tier_required = regular (all approved members) or special (special members only)
create table if not exists public.member_posts (
  id bigint generated always as identity primary key,
  section text not null default 'forex' check (section in ('forex','politics','general')),
  tier_required text not null default 'regular' check (tier_required in ('regular','special')),
  visible boolean not null default true,
  title text not null,
  body text,
  image_url text,
  video_url text,
  audio_url text,
  created_at timestamptz not null default now()
);
alter table public.member_posts enable row level security;

create or replace function public.my_tier() returns text
language sql stable security definer set search_path = public as $$
  select tier from profiles where id = auth.uid() and status = 'approved';
$$;

drop policy if exists "members read" on public.member_posts;
create policy "members read" on public.member_posts for select using (
  is_admin() or (visible and (
    (tier_required = 'regular' and my_tier() in ('regular','special')) or
    (tier_required = 'special' and my_tier() = 'special'))));

drop policy if exists "admin write" on public.member_posts;
create policy "admin write" on public.member_posts for all using (is_admin()) with check (is_admin());

-- 4. Online meetings (Jitsi or any link). A post with meeting_url shows as a meeting with a Join button.
alter table public.member_posts add column if not exists meeting_url text;
alter table public.member_posts add column if not exists starts_at timestamptz;
