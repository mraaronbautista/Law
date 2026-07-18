-- Fixes "infinite recursion detected in policy for relation profiles"
-- (Postgres error 42P17). The original policies subqueried `profiles` from
-- within a policy ON `profiles`, which re-triggers that same policy on
-- itself. Routing the lookup through a SECURITY DEFINER function breaks the
-- cycle, since the function runs with its owner's privileges (bypassing
-- RLS) rather than the calling user's.

create or replace function public.get_my_partner_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select partner_id from public.profiles where id = auth.uid();
$$;

drop policy if exists "profiles are viewable by self or linked partner" on public.profiles;
create policy "profiles are viewable by self or linked partner"
  on public.profiles for select
  using (id = auth.uid() or id = public.get_my_partner_id());

drop policy if exists "classes are viewable by owner or linked partner" on public.classes;
create policy "classes are viewable by owner or linked partner"
  on public.classes for select
  using (owner_id = auth.uid() or owner_id = public.get_my_partner_id());

drop policy if exists "syllabi are viewable via class visibility" on public.syllabi;
create policy "syllabi are viewable via class visibility"
  on public.syllabi for select
  using (
    class_id in (
      select id from public.classes
      where owner_id = auth.uid() or owner_id = public.get_my_partner_id()
    )
  );

drop policy if exists "reading_assignments are viewable via class visibility" on public.reading_assignments;
create policy "reading_assignments are viewable via class visibility"
  on public.reading_assignments for select
  using (
    class_id in (
      select id from public.classes
      where owner_id = auth.uid() or owner_id = public.get_my_partner_id()
    )
  );

drop policy if exists "digests are viewable by author or linked partner" on public.digests;
create policy "digests are viewable by author or linked partner"
  on public.digests for select
  using (user_id = auth.uid() or user_id = public.get_my_partner_id());

drop policy if exists "syllabi files are accessible by uploader or linked partner" on storage.objects;
create policy "syllabi files are accessible by uploader or linked partner"
  on storage.objects for select
  using (
    bucket_id = 'syllabi'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or (storage.foldername(name))[1] = public.get_my_partner_id()::text
    )
  );
