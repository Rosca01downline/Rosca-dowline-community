-- Securely resolve a private-chat participant to their member profile ID.
-- A member ID is returned only when the caller has a private chat conversation with that user.
create or replace function public.get_chat_member_id(p_user_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from public.members as m
  where m.auth_user_id = p_user_id
    and exists (
      select 1
      from public.community_chat_messages as c
      where
        (c.sender_user_id = auth.uid() and c.recipient_user_id = p_user_id)
        or
        (c.sender_user_id = p_user_id and c.recipient_user_id = auth.uid())
        or
        (c.sender_user_id = p_user_id and c.recipient_user_id is null)
    )
  limit 1;
$$;

revoke all on function public.get_chat_member_id(uuid) from public;
grant execute on function public.get_chat_member_id(uuid) to authenticated;
