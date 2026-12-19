-- Nexora Database Schema
-- Tables: profiles, opportunities, bookmarks, applications

create extension if not exists "pgcrypto";

-- 1. Profiles (1 row per student, created on onboarding completion)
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Opportunities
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
  click_count int not null default 0,
  trending_score int not null default 50,
  created_at timestamptz not null default now()
);

-- 3. Bookmarks (composite PK prevents duplicates)
create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

-- 4. Applications (composite PK prevents duplicates)
create table if not exists public.applications (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'Interested' check (status in ('Interested', 'Applied', 'Shortlisted', 'Rejected', 'Selected')),
  applied_date timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

-- 5. Security-definer function to increment click_count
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

-- 6. Row Level Security
alter table public.profiles enable row level security;
alter table public.opportunities enable row level security;
alter table public.bookmarks enable row level security;
alter table public.applications enable row level security;

-- Profiles: users can only read/write their own profile
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Opportunities: everyone can read active opportunities whose deadline hasn't passed; poster can read/edit/delete own
drop policy if exists "Public reads active unexpired opportunities" on public.opportunities;
create policy "Public reads active unexpired opportunities" on public.opportunities
  for select using (
    (status = 'active' and deadline > now())
    or auth.uid() = posted_by
  );

drop policy if exists "Authenticated users insert opportunities" on public.opportunities;
create policy "Authenticated users insert opportunities" on public.opportunities
  for insert with check (auth.uid() is not null and auth.uid() = posted_by);

drop policy if exists "Poster updates own opportunities" on public.opportunities;
create policy "Poster updates own opportunities" on public.opportunities
  for update using (auth.uid() = posted_by) with check (auth.uid() = posted_by);

drop policy if exists "Poster deletes own opportunities" on public.opportunities;
create policy "Poster deletes own opportunities" on public.opportunities
  for delete using (auth.uid() = posted_by);

-- Bookmarks: users can only read/write their own
drop policy if exists "Users manage own bookmarks" on public.bookmarks;
create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Applications: users can only read/write their own
drop policy if exists "Users manage own applications" on public.applications;
create policy "Users manage own applications" on public.applications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
