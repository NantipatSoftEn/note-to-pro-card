-- How a deck plays against others: a Leader, a plan and boards for each.
alter table cards.decks
  add column matchups jsonb not null default '[]';
