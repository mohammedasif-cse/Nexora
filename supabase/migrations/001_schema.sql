-- Nexora Schema: StudentProfile, Opportunity, Bookmark, Application

create extension if not exists "pgcrypto";

-- 1. Student profiles linked to auth.users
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
  onboarding_completed boolean not null default false,
  role text not null default 'student' check (role in ('student', 'organizer', 'admin')),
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
  apply_url text not null,
  posted_by uuid references auth.users(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'closed')),
  trending_score int not null default 50,
  created_at timestamptz not null default now()
);

-- 3. Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, opportunity_id)
);

-- 4. Applications
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'Interested' check (status in ('Interested', 'Applied', 'Shortlisted', 'Rejected', 'Selected')),
  applied_date timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, opportunity_id)
);

-- Trigger to auto-create profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.opportunities enable row level security;
alter table public.bookmarks enable row level security;
alter table public.applications enable row level security;

-- Profiles policies
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Opportunities policies
create policy "Anyone can view active opportunities" on public.opportunities
  for select using (true);
create policy "Authenticated users can post opportunities" on public.opportunities
  for insert with check (auth.uid() is not null);
create policy "Posters can update own opportunities" on public.opportunities
  for update using (auth.uid() = posted_by);

-- Bookmarks policies
create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Applications policies
create policy "Users manage own applications" on public.applications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
