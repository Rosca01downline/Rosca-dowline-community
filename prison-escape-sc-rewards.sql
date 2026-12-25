-- Prison Escape SC rewards: 10 SC per successful mission, max 100 SC per Madagascar calendar day.
-- Apply this file in Supabase SQL Editor before testing the game reward.

create table if not exists public.prison_escape_reward_claims (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  claim_id uuid not null,
  mission_number integer not null check (mission_number > 0),
  reward_sc integer not null default 10 check (reward_sc = 10),
  claimed_at timestamptz not null default now(),
  constraint prison_escape_reward_claims_member_claim_unique unique (member_id, claim_id)
);

create index if not exists prison_escape_reward_claims_member_date_idx
  on public.prison_escape_reward_claims (member_id, claimed_at desc);

alter table public.prison_escape_reward_claims enable row level security;
revoke all on public.prison_escape_reward_claims from anon, authenticated;

create or replace function public.claim_prison_escape_reward(
  p_mission_number integer,
  p_claim_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_member_id uuid;
  v_balance numeric;
  v_daily_earned integer;
begin
  if auth.uid() is null then
    raise exception 'Mila miditra amin''ny kaonty ianao.';
  end if;
  if p_mission_number is null or p_mission_number < 1 or p_claim_id is null then
    raise exception 'Tsy mety ny angona valisoa.';
  end if;

  select m.id into v_member_id
  from public.members m
  where m.auth_user_id = auth.uid()
    and lower(coalesce(m.status, '')) = 'active'
  for update;

  if v_member_id is null then
    raise exception 'Mpikambana ACTIVE ihany no mahazo valisoa SC.';
  end if;

  select b.balance_sc into v_balance
  from public.ludo_virtual_balances b
  where b.member_id = v_member_id
  for update;

  if not found then
    raise exception 'Tsy mbola misy solde Ludo SC amin''ity kaonty ity.';
  end if;

  if exists (
    select 1 from public.prison_escape_reward_claims c
    where c.member_id = v_member_id and c.claim_id = p_claim_id
  ) then
    return jsonb_build_object('status', 'already_claimed', 'balance_sc', v_balance);
  end if;

  select coalesce(sum(c.reward_sc), 0)::integer into v_daily_earned
  from public.prison_escape_reward_claims c
  where c.member_id = v_member_id
    and (c.claimed_at at time zone 'Indian/Antananarivo')::date =
        (now() at time zone 'Indian/Antananarivo')::date;

  if v_daily_earned >= 100 then
    return jsonb_build_object(
      'status', 'daily_limit',
      'daily_earned_sc', v_daily_earned,
      'balance_sc', v_balance
    );
  end if;

  insert into public.prison_escape_reward_claims
    (member_id, claim_id, mission_number, reward_sc)
  values
    (v_member_id, p_claim_id, p_mission_number, 10);

  update public.ludo_virtual_balances
  set balance_sc = balance_sc + 10
  where member_id = v_member_id
  returning balance_sc into v_balance;

  return jsonb_build_object(
    'status', 'credited',
    'reward_sc', 10,
    'daily_earned_sc', v_daily_earned + 10,
    'balance_sc', v_balance
  );
end;
$$;

revoke all on function public.claim_prison_escape_reward(integer, uuid) from public, anon;
grant execute on function public.claim_prison_escape_reward(integer, uuid) to authenticated;
