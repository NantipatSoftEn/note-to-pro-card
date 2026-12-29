-- Both players' names and the match number, also for members who open a shared
-- replay. Run this before the site that reads my_name goes live.
-- To undo: run the function from 20261228150000_cards_replays.sql again, with
-- "create or replace"; alter table cards.replays drop column my_name;

alter table cards.replays
  add column my_name text not null default '' check (char_length(my_name) <= 100);

grant insert (my_name), update (my_name) on cards.replays to authenticated;

-- Replacing it keeps who may run it.
create or replace function cards.shared_replay(token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'match_id', r.match_id,
    'my_leader', r.my_leader,
    'foe_leader', r.foe_leader,
    'my_name', r.my_name,
    'foe_name', r.foe_name,
    'won', r.won,
    'turns', r.turns,
    'data', r.data,
    'notes', r.notes
  )
  from cards.replays r
  where r.share_token = token and (select cards.is_member());
$$;
