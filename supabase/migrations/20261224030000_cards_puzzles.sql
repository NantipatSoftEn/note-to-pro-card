-- The practice puzzles of the lethal page, one row for each puzzle.
-- To undo: drop table cards.puzzles;

create table cards.puzzles (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create trigger keep_newest before update on cards.puzzles
  for each row execute function cards.keep_newest();

alter table cards.puzzles enable row level security;

create policy "own puzzles" on cards.puzzles for all to authenticated
  using (user_id = (select auth.uid()) and (select cards.is_member()))
  with check (user_id = (select auth.uid()) and (select cards.is_member()));

grant select, insert, update on cards.puzzles to authenticated;
grant all on cards.puzzles to service_role;
