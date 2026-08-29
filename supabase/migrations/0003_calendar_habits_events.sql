-- 1L Companion: calendar events and habit tracking.
-- Reuses the shared-visibility pattern from 0001 (public.get_my_partner_id()).

-- ---------------------------------------------------------------------------
-- events: one-off or dated items you add directly (exam, deadline, appointment)
-- ---------------------------------------------------------------------------
create type public.event_type as enum ('exam', 'deadline', 'appointment', 'other');

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  start_at timestamptz not null,
  end_at timestamptz,
  all_day boolean not null default false,
  type public.event_type not null default 'other',
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

create policy "events are viewable by owner or linked partner"
  on public.events for select
  using (owner_id = auth.uid() or owner_id = public.get_my_partner_id());

create policy "events are writable by owner"
  on public.events for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- habits: recurring items tracked with daily checkmarks
-- ---------------------------------------------------------------------------
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  -- 0 = Sunday ... 6 = Saturday. Defaults to every day.
  days_of_week smallint[] not null default '{0,1,2,3,4,5,6}',
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.habits enable row level security;

create policy "habits are viewable by owner or linked partner"
  on public.habits for select
  using (owner_id = auth.uid() or owner_id = public.get_my_partner_id());

create policy "habits are writable by owner"
  on public.habits for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- habit_completions: one row per habit per day it was checked off
-- ---------------------------------------------------------------------------
create table if not exists public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  completed_date date not null,
  completed_at timestamptz not null default now(),
  unique (habit_id, completed_date)
);

alter table public.habit_completions enable row level security;

create policy "habit_completions are viewable via habit visibility"
  on public.habit_completions for select
  using (
    habit_id in (
      select id from public.habits
      where owner_id = auth.uid() or owner_id = public.get_my_partner_id()
    )
  );

create policy "habit_completions are writable by habit owner"
  on public.habit_completions for all
  using (habit_id in (select id from public.habits where owner_id = auth.uid()))
  with check (habit_id in (select id from public.habits where owner_id = auth.uid()));
