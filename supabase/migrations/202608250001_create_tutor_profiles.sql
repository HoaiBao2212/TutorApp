do $$
begin
  create type public.teaching_mode as enum ('online', 'offline', 'hybrid');
exception
  when duplicate_object then null;
end
$$;

create table if not exists public.tutor_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  headline text not null default '',
  bio text,
  education text,
  qualifications text,
  subjects text[] not null default '{}',
  teaching_levels text[] not null default '{}',
  experience_years smallint not null default 0,
  hourly_rate numeric not null default 0,
  teaching_mode public.teaching_mode not null default 'online',
  location text,
  availability jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tutor_profiles_experience_years_check
    check (experience_years between 0 and 60),
  constraint tutor_profiles_hourly_rate_check
    check (hourly_rate between 0 and 100000000)
);

-- Align older TutorApp databases without replacing or deleting existing data.
alter table public.tutor_profiles
  add column if not exists headline text not null default '',
  add column if not exists subjects text[] not null default '{}',
  add column if not exists teaching_levels text[] not null default '{}';

create index if not exists tutor_profiles_subjects_idx
  on public.tutor_profiles using gin (subjects);

create index if not exists tutor_profiles_teaching_levels_idx
  on public.tutor_profiles using gin (teaching_levels);

alter table public.tutor_profiles enable row level security;

-- Remove legacy/duplicate policy names before installing one canonical policy set.
drop policy if exists "Authenticated users can view tutor profiles" on public.tutor_profiles;
drop policy if exists "Tutors can create their own tutor profile" on public.tutor_profiles;
drop policy if exists "Tutors can update their own tutor profile" on public.tutor_profiles;
drop policy if exists tutor_profiles_select_authenticated on public.tutor_profiles;
drop policy if exists tutor_profiles_insert_own on public.tutor_profiles;
drop policy if exists tutor_profiles_update_own on public.tutor_profiles;

create policy tutor_profiles_select_authenticated
  on public.tutor_profiles
  for select
  to authenticated
  using (true);

create policy tutor_profiles_insert_own
  on public.tutor_profiles
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and public.has_role('tutor'::public.user_role)
  );

create policy tutor_profiles_update_own
  on public.tutor_profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and public.has_role('tutor'::public.user_role)
  );

create or replace function public.set_tutor_profile_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_tutor_profile_updated_at on public.tutor_profiles;
create trigger set_tutor_profile_updated_at
  before update on public.tutor_profiles
  for each row
  execute function public.set_tutor_profile_updated_at();

grant select, insert, update on public.tutor_profiles to authenticated;
