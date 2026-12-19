-- Nexora Complete Idempotent Setup Script
-- Safe to run multiple times in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  college text not null default '',
  degree text not null default '',
  branch text not null default '',
  current_year int check (current_year between 1 and 6),
  graduation_year int,
  cgpa numeric(4, 2) check (cgpa >= 0 and cgpa <= 10),
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  preferred_mode text not null default '',
  preferred_locations text[] not null default '{}',
  opportunity_types text[] not null default '{}',
  onboarding_completed boolean not null default true,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in ('Hackathon', 'Internship', 'Competition')),
  organization text not null,
  logo text not null default '',
  description text not null,
  mode text not null check (mode in ('remote', 'onsite', 'hybrid')),
  location text not null default '',
  stipend_or_prize text not null default '',
  start_date timestamptz not null,
  deadline timestamptz not null,
  team_size_min int not null default 1,
  team_size_max int not null default 1,
  required_skills text[] not null default '{}',
  eligible_degrees text[] not null default '{}',
  eligible_branches text[] not null default '{}',
  eligible_years int[] not null default '{}',
  min_cgpa numeric(4, 2) not null default 0,
  apply_url text not null check (apply_url like 'https://%'),
  posted_by uuid references auth.users(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'closed')),
  source_name text,
  last_verified date,
  link_status text not null default 'unchecked' check (link_status in ('unchecked', 'ok', 'broken', 'unsure')),
  link_checked_at timestamptz,
  beginner_friendly boolean not null default false,
  click_count int not null default 0,
  trending_score int not null default 50,
  created_at timestamptz not null default now()
);

alter table public.opportunities add column if not exists source_name text;
alter table public.opportunities add column if not exists last_verified date;
alter table public.opportunities add column if not exists link_status text not null default 'unchecked';
alter table public.opportunities add column if not exists link_checked_at timestamptz;
alter table public.opportunities add column if not exists beginner_friendly boolean not null default false;
alter table public.opportunities add column if not exists click_count int not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'opportunities_apply_url_unique'
  ) then
    alter table public.opportunities
      add constraint opportunities_apply_url_unique unique (apply_url);
  end if;
end $$;

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

create table if not exists public.applications (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'Interested' check (status in ('Interested', 'Applied', 'Shortlisted', 'Rejected', 'Selected')),
  applied_date timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

-- 2. Functions
create or replace function public.increment_click(opp_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.opportunities
  set click_count = click_count + 1
  where id = opp_id;
end;
$$;

grant execute on function public.increment_click(uuid) to authenticated, anon;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Prevent normal users from changing is_admin
create or replace function public.guard_is_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_current_user_admin() then
    if tg_op = 'INSERT' then
      new.is_admin := false;
    elsif tg_op = 'UPDATE' then
      new.is_admin := old.is_admin;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_is_admin on public.profiles;
create trigger trg_guard_is_admin
  before insert or update on public.profiles
  for each row execute procedure public.guard_is_admin();

-- 3. Row Level Security
alter table public.profiles enable row level security;
alter table public.opportunities enable row level security;
alter table public.bookmarks enable row level security;
alter table public.applications enable row level security;

-- Profiles
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id and is_admin = false);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid()));

-- Opportunities
drop policy if exists "Public reads active unexpired opportunities" on public.opportunities;
create policy "Public reads active unexpired opportunities" on public.opportunities
  for select using (
    (status = 'active' and deadline > now())
    or auth.uid() = posted_by
    or public.is_current_user_admin()
  );

drop policy if exists "Authenticated users insert opportunities" on public.opportunities;
create policy "Authenticated users insert opportunities" on public.opportunities
  for insert with check (
    (auth.uid() is not null and auth.uid() = posted_by)
    or public.is_current_user_admin()
  );

drop policy if exists "Poster or admin updates opportunities" on public.opportunities;
create policy "Poster or admin updates opportunities" on public.opportunities
  for update using (auth.uid() = posted_by or public.is_current_user_admin())
  with check (auth.uid() = posted_by or public.is_current_user_admin());

drop policy if exists "Poster or admin deletes opportunities" on public.opportunities;
create policy "Poster or admin deletes opportunities" on public.opportunities
  for delete using (auth.uid() = posted_by or public.is_current_user_admin());

-- Bookmarks
drop policy if exists "Users manage own bookmarks" on public.bookmarks;
create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Applications
drop policy if exists "Users manage own applications" on public.applications;
create policy "Users manage own applications" on public.applications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Make kit26mohammedasifcsed@gmail.com admin (insert if missing, update if exists)
update public.profiles
set is_admin = true
where id = (select id from auth.users where email = 'kit26mohammedasifcsed@gmail.com');

insert into public.profiles (id, email, full_name, onboarding_completed, is_admin)
select id, email, coalesce(raw_user_meta_data->>'full_name', 'Admin'), true, true
from auth.users
where email = 'kit26mohammedasifcsed@gmail.com'
on conflict (id) do update set is_admin = true;

-- 5. Insert the two real listings
insert into public.opportunities (
  title, type, organization, logo, description, mode, location,
  stipend_or_prize, start_date, deadline, team_size_min, team_size_max,
  required_skills, eligible_degrees, eligible_branches, eligible_years,
  min_cgpa, apply_url, source_name, beginner_friendly, status, last_verified
)
values
  (
    'FOSS Hack 2027',
    'Hackathon',
    'FOSS United',
    'FU',
    'Annual pan-India open-source hackathon by FOSS United. Open to all branches and years, beginner friendly.',
    'hybrid',
    'India / Hybrid',
    '₹5,00,000 prize pool',
    '2027-01-15T09:00:00Z',
    '2027-01-31T23:59:00Z',
    1,
    4,
    array['Open Source'],
    array['B.Tech', 'B.E.', 'BCA', 'B.Sc', 'M.Tech', 'MCA', 'M.Sc', 'MBA', 'BBA', 'Ph.D', 'Other'],
    array['All Branches'],
    array[1, 2, 3, 4],
    0,
    'https://fossunited.org/fosshack/2027',
    'FOSS United',
    true,
    'active',
    current_date
  ),
  (
    'Winter Hacks',
    'Hackathon',
    'WeMakeDevs x AWS',
    'WM',
    'Online hackathon by WeMakeDevs x AWS for university students in India. Free to participate.',
    'remote',
    'Online (India)',
    'Free',
    '2026-12-10T09:00:00Z',
    '2026-12-19T23:59:00Z',
    1,
    4,
    array['AWS', 'Cloud & DevOps'],
    array['B.Tech', 'B.E.', 'BCA', 'B.Sc', 'M.Tech', 'MCA', 'M.Sc', 'MBA', 'BBA', 'Ph.D', 'Other'],
    array['All Branches'],
    array[1, 2, 3, 4],
    0,
    'https://www.wemakedevs.org/blogs/announcing-winter-hacks',
    'WeMakeDevs',
    true,
    'active',
    current_date
  )
on conflict (apply_url) do update set
  title = excluded.title,
  type = excluded.type,
  organization = excluded.organization,
  description = excluded.description,
  mode = excluded.mode,
  location = excluded.location,
  stipend_or_prize = excluded.stipend_or_prize,
  deadline = excluded.deadline,
  eligible_branches = excluded.eligible_branches,
  eligible_years = excluded.eligible_years,
  source_name = excluded.source_name,
  beginner_friendly = excluded.beginner_friendly,
  status = excluded.status,
  last_verified = excluded.last_verified;
