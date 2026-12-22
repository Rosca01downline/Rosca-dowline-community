-- Add a short, public member-written profile description.
alter table public.profiles
  add column if not exists bio text;

grant update (bio) on public.profiles to authenticated;

create or replace function public.get_public_member_profile(p_member_id uuid)
returns table(
  member_id uuid,
  full_name text,
  avatar_url text,
  bio text,
  balance_sc numeric,
  total_couronnes bigint,
  sponsor_name text,
  filleuls_count bigint
)
language sql
security definer
set search_path = public, pg_temp
as $function$
  select
    m.id,
    m.full_name,
    p.avatar_url,
    coalesce(p.bio, ''),
    coalesce(b.balance_sc, 0)::numeric,
    (
      select count(*)
      from public.ludo_gift_transfers g
      where g.gift_code in ('couronne', 'couronne_vip')
        and (g.sender_member_id = m.id or g.recipient_member_id = m.id)
    )::bigint,
    coalesce(s.full_name, 'Tsy misy'),
    (
      select count(*) from public.members child where child.sponsor_id::text = m.id::text
    )::bigint
  from public.members m
  left join public.profiles p on p.id = m.auth_user_id
  left join public.ludo_virtual_balances b on b.member_id = m.id
  left join public.members s on s.id::text = m.sponsor_id::text
  where m.id = p_member_id
  limit 1;
$function$;

revoke all on function public.get_public_member_profile(uuid) from public;
grant execute on function public.get_public_member_profile(uuid) to authenticated;
