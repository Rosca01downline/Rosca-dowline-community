-- ROSCA member profile photos
alter table public.profiles
  add column if not exists avatar_url text;

grant update (avatar_url) on public.profiles to authenticated;

drop policy if exists "Members can update own profile avatar" on public.profiles;
create policy "Members can update own profile avatar"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'member-avatars',
  'member-avatars',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can view member avatars" on storage.objects;
create policy "Public can view member avatars"
  on storage.objects for select
  to public
  using (bucket_id = 'member-avatars');

drop policy if exists "Members can upload own avatar" on storage.objects;
create policy "Members can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'member-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Members can update own avatar" on storage.objects;
create policy "Members can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'member-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'member-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Members can delete own avatar" on storage.objects;
create policy "Members can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'member-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
