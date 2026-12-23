-- The combo boards of a deck: cards, notes and arrows with their places.
alter table cards.decks
  add column combos jsonb not null default '[]';
