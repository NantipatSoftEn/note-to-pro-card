-- Notes, decks and custom cards for the card app, kept in their own schema so
-- that they stay apart from anything else in the same Supabase project.
-- To undo: drop schema cards cascade;

create schema cards;

create table cards.notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null, -- card number, e.g. OP01-016
  text text not null default '',
  thai text not null default '',
  updated_at timestamptz not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table cards.decks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  name text not null default '',
  leader_id text,
  cards jsonb not null default '{}', -- card number to number of copies
  note text not null default '',
  updated_at timestamptz not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table cards.custom_cards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

-- A device that was offline must not overwrite a newer edit.
create function cards.keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end $$;

revoke execute on function cards.keep_newest() from public;

create trigger keep_newest before update on cards.notes
  for each row execute function cards.keep_newest();
create trigger keep_newest before update on cards.decks
  for each row execute function cards.keep_newest();
create trigger keep_newest before update on cards.custom_cards
  for each row execute function cards.keep_newest();

alter table cards.notes enable row level security;
alter table cards.decks enable row level security;
alter table cards.custom_cards enable row level security;

create policy "own notes" on cards.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own decks" on cards.decks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own custom cards" on cards.custom_cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Signed-in users only. Rows are marked deleted, never removed, so that a
-- delete reaches the other devices.
grant usage on schema cards to authenticated, service_role;
grant select, insert, update on all tables in schema cards to authenticated;
grant all on all tables in schema cards to service_role;
