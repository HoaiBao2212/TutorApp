create table if not exists public.tutor_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  headline text not null default '',
  bio text not null default '',
  subjects text[] not null default '{}',
  teaching_levels text[] not null default '{}',
  teaching_modes text[] not null default '{}',
  years_experience integer not null default 0
    check (years_experience between 0 and 60),
  hourly_rate integer not null default 0
    check (hourly_rate between 0 and 100000000),
  city text not null default '',
  education text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tutor_profiles_teaching_modes_check
    check (teaching_modes <@ array['online', 'in_person']::text[])
);

alter table public.tutor_profiles enable row level security;

drop policy if exists "Authenticated users can view tutor profiles" on public.tutor_profiles;
create policy "Authenticated users can view tutor profiles"
  on public.tutor_profiles
  for select
  to authenticated
  using (true);

drop policy if exists "Tutors can create their own tutor profile" on public.tutor_profiles;
create policy "Tutors can create their own tutor profile"
  on public.tutor_profiles
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'tutor'
    )
  );

drop policy if exists "Tutors can update their own tutor profile" on public.tutor_profiles;
create policy "Tutors can update their own tutor profile"
  on public.tutor_profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'tutor'
    )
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
