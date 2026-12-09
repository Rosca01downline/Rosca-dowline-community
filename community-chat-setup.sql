-- CHAT COMMUNAUTAIRE ROSCA
-- Alefaso indray mandeha ao amin'ny Supabase SQL Editor.
create table if not exists public.community_chat_messages (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists community_chat_messages_created_at_idx
  on public.community_chat_messages (created_at desc);

alter table public.community_chat_messages enable row level security;

drop policy if exists "Authenticated members can read community chat" on public.community_chat_messages;
create policy "Authenticated members can read community chat"
  on public.community_chat_messages for select
  to authenticated using (true);

drop policy if exists "Users can send their own community chat messages" on public.community_chat_messages;
create policy "Users can send their own community chat messages"
  on public.community_chat_messages for insert
  to authenticated with check (sender_user_id = auth.uid());

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'community_chat_messages'
  ) then
    alter publication supabase_realtime add table public.community_chat_messages;
  end if;
end $$;
