-- 1L Companion: core schema, RLS, and storage policies.
-- Run via `supabase db push` or paste into the Supabase SQL editor.

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, plus the partner link that powers
-- "separate accounts, shared visibility". Linking is symmetric: when two
-- accounts are linked, both rows point partner_id at each other.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null default '',
  partner_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A policy on `profiles` cannot subquery `profiles` directly (Postgres
-- raises "infinite recursion detected in policy for relation" — the
-- subquery re-triggers this same policy on itself). Route the lookup
-- through a SECURITY DEFINER function instead, which runs with the
-- privileges of its owner (bypassing RLS) rather than the caller's.
create or replace function public.get_my_partner_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select partner_id from public.profiles where id = auth.uid();
$$;

create policy "profiles are viewable by self or linked partner"
  on public.profiles for select
  using (id = auth.uid() or id = public.get_my_partner_id());

create policy "profiles are editable by self"
  on public.profiles for update
  using (id = auth.uid());

-- auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- classes
-- ---------------------------------------------------------------------------
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  professor text,
  term text,
  created_at timestamptz not null default now()
);

alter table public.classes enable row level security;

create policy "classes are viewable by owner or linked partner"
  on public.classes for select
  using (
    owner_id = auth.uid()
    or owner_id = public.get_my_partner_id()
  );

create policy "classes are writable by owner"
  on public.classes for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- syllabi: uploaded file + Claude's structured extraction
-- ---------------------------------------------------------------------------
create table if not exists public.syllabi (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  storage_path text not null,
  raw_text text,
  parsed_json jsonb,
  uploaded_at timestamptz not null default now()
);

alter table public.syllabi enable row level security;

create policy "syllabi are viewable via class visibility"
  on public.syllabi for select
  using (
    class_id in (
      select id from public.classes
      where owner_id = auth.uid()
         or owner_id = public.get_my_partner_id()
    )
  );

create policy "syllabi are writable by class owner"
  on public.syllabi for all
  using (class_id in (select id from public.classes where owner_id = auth.uid()))
  with check (class_id in (select id from public.classes where owner_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- reading_assignments: one row per reading item extracted from a syllabus
-- ---------------------------------------------------------------------------
create type public.reading_type as enum ('case', 'book_chapter', 'article');
create type public.reading_status as enum ('unresolved', 'case_found', 'link_found');

create table if not exists public.reading_assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  syllabus_id uuid references public.syllabi (id) on delete set null,
  due_date date,
  type public.reading_type not null,
  title text not null,
  citation text,
  page_range text,
  resolved_source_url text,
  resolved_text text,
  status public.reading_status not null default 'unresolved',
  created_at timestamptz not null default now()
);

alter table public.reading_assignments enable row level security;

create policy "reading_assignments are viewable via class visibility"
  on public.reading_assignments for select
  using (
    class_id in (
      select id from public.classes
      where owner_id = auth.uid()
         or owner_id = public.get_my_partner_id()
    )
  );

create policy "reading_assignments are writable by class owner"
  on public.reading_assignments for all
  using (class_id in (select id from public.classes where owner_id = auth.uid()))
  with check (class_id in (select id from public.classes where owner_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- digests: case briefs, written in-app or uploaded, with optional AI feedback
-- ---------------------------------------------------------------------------
create table if not exists public.digests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reading_assignment_id uuid references public.reading_assignments (id) on delete cascade,
  content text not null,
  ai_feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.digests enable row level security;

create policy "digests are viewable by author or linked partner"
  on public.digests for select
  using (
    user_id = auth.uid()
    or user_id = public.get_my_partner_id()
  );

create policy "digests are writable by author"
  on public.digests for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- storage: private bucket for uploaded syllabus files, one folder per user
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('syllabi', 'syllabi', false)
on conflict (id) do nothing;

create policy "syllabi files are accessible by uploader or linked partner"
  on storage.objects for select
  using (
    bucket_id = 'syllabi'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or (storage.foldername(name))[1] = public.get_my_partner_id()::text
    )
  );

create policy "syllabi files are writable by uploader"
  on storage.objects for insert
  with check (bucket_id = 'syllabi' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "syllabi files are deletable by uploader"
  on storage.objects for delete
  using (bucket_id = 'syllabi' and (storage.foldername(name))[1] = auth.uid()::text);
