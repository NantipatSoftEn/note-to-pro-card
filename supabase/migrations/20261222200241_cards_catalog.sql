-- Facts about every published card, one row per card number. No pictures and no
-- effect text. To undo: drop table cards.catalog;
create table cards.catalog (
  id text primary key, -- card number, e.g. OP01-016
  name text not null,
  type text not null check (type in ('Leader', 'Character', 'Event', 'Stage')),
  colors text[] not null default '{}',
  cost integer,
  power integer,
  counter integer,
  life integer,
  attribute text not null default '',
  traits text not null default '',
  rarity text not null default '',
  set_id text not null,
  set_name text not null default '',
  imported_at timestamptz not null default now()
);

alter table cards.catalog enable row level security;

-- Signed-in users can read. Only an import, run as an admin, writes.
create policy "read catalog" on cards.catalog for select to authenticated using (true);
grant select on cards.catalog to authenticated;
grant all on cards.catalog to service_role;
