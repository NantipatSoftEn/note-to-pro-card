-- Decks that all members see and edit together. Private decks stay in
-- cards.decks. A shared deck is deleted by the member who added it or the owner.
--
-- Copies the decks that exist now into the shared list. The private ones are
-- left in place: the site removes them after it has added the matchups, which
-- are stored on the member's device only.
--
-- To undo: drop table cards.shared_decks; drop function cards.stamp_shared_deck();
-- That deletes the shared decks. Those the site already moved have no other copy.

create table cards.shared_decks (
  -- Chosen by the site. A deck keeps its id when it moves here from cards.decks,
  -- because matchups link to decks by id.
  id text primary key check (char_length(id) between 1 and 100),
  name text not null default '' check (char_length(name) <= 200),
  leader_id text,
  cards jsonb not null default '{}', -- card number to number of copies
  note text not null default '',
  combos jsonb not null default '[]',
  matchups jsonb not null default '[]',
  -- The deck stays when the account of the member is removed.
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_by_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Goes up with each save. The site saves only over the version it has read.
  version integer not null default 1
);
create index shared_decks_created_by on cards.shared_decks (created_by);

-- Runs as its creator to read the member's name. Members see each other's
-- names, or the part of the address before the @, but never the full address.
create function cards.stamp_shared_deck() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_by_name := coalesce((
      select left(coalesce(
        nullif(btrim(raw_user_meta_data ->> 'full_name'), ''),
        split_part(email, '@', 1)
      ), 100)
      from auth.users where id = new.created_by
    ), '');
  -- Removing an account clears created_by, which is not an edit of the deck.
  elsif new.created_by is not distinct from old.created_by then
    new.version := old.version + 1;
    new.updated_at := now();
  end if;
  return new;
end $$;
revoke execute on function cards.stamp_shared_deck() from public;

create trigger stamp before insert or update on cards.shared_decks
  for each row execute function cards.stamp_shared_deck();

alter table cards.shared_decks enable row level security;

create policy "members read shared decks" on cards.shared_decks
  for select to authenticated using ((select cards.is_member()));
create policy "members add shared decks" on cards.shared_decks
  for insert to authenticated
  with check (created_by = (select auth.uid()) and (select cards.is_member()));
create policy "members edit shared decks" on cards.shared_decks
  for update to authenticated
  using ((select cards.is_member())) with check ((select cards.is_member()));
create policy "members remove own shared decks, owner any" on cards.shared_decks
  for delete to authenticated
  using (
    (created_by = (select auth.uid()) and (select cards.is_member()))
    or (select cards.is_owner())
  );

grant select, delete on cards.shared_decks to authenticated;
-- Who added a deck, its times and its version are set by the database only.
grant insert (id, name, leader_id, cards, note, combos, matchups)
  on cards.shared_decks to authenticated;
grant update (name, leader_id, cards, note, combos, matchups)
  on cards.shared_decks to authenticated;
grant all on cards.shared_decks to service_role;

-- An updated_at before created_at marks a copy that nobody has saved since.
insert into cards.shared_decks
  (id, name, leader_id, cards, note, combos, created_by, updated_at)
select id, left(name, 200), leader_id, cards, note, combos, user_id,
  least(updated_at, now() - interval '1 second')
from cards.decks
where not deleted
order by updated_at desc
on conflict (id) do nothing;
