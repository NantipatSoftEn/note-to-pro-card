-- Replays of games on oplaytcg.com that members import from a file. Private to
-- the member, who can let other members read one through a link.
-- To undo: drop function cards.shared_replay(uuid); drop table cards.replays;

create table cards.replays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The game's own id, so that importing it again replaces the first import.
  match_id text not null check (char_length(match_id) between 1 and 100),
  -- Shown in the list, which does not read the large column with the game.
  my_leader text not null check (char_length(my_leader) <= 40),
  foe_leader text not null check (char_length(foe_leader) <= 40),
  foe_name text not null default '' check (char_length(foe_name) <= 100),
  won boolean,
  turns integer not null check (turns between 1 and 1000),
  data jsonb not null check (octet_length(data::text) <= 3000000),
  notes jsonb not null default '{}' check (octet_length(notes::text) <= 200000),
  -- Null while the replay is not shared.
  share_token uuid unique,
  created_at timestamptz not null default now(),
  unique (user_id, match_id)
);

alter table cards.replays enable row level security;

create policy "own replays" on cards.replays for all to authenticated
  using (user_id = (select auth.uid()) and (select cards.is_member()))
  with check (user_id = (select auth.uid()) and (select cards.is_member()));

grant select, delete on cards.replays to authenticated;
grant insert (match_id, my_leader, foe_leader, foe_name, won, turns, data)
  on cards.replays to authenticated;
grant update (
  match_id, my_leader, foe_leader, foe_name, won, turns, data, notes, share_token
) on cards.replays to authenticated;
grant all on cards.replays to service_role;

-- Runs as its creator, because members can't read each other's rows. The token
-- is the permission. It leaves out the opponent's name. Null when unknown.
create function cards.shared_replay(token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'my_leader', r.my_leader,
    'foe_leader', r.foe_leader,
    'won', r.won,
    'turns', r.turns,
    'data', r.data,
    'notes', r.notes
  )
  from cards.replays r
  where r.share_token = token and (select cards.is_member());
$$;
revoke execute on function cards.shared_replay(uuid) from public;
grant execute on function cards.shared_replay(uuid) to authenticated, service_role;
