-- Articles that every member can read and only the owner can write. A chapter
-- is its own row, so that readers load one at a time.
-- To undo: drop table cards.article_chapters; drop table cards.articles;

create table cards.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  summary text not null default '',
  source_url text not null default '' check (source_url = '' or source_url ~ '^https?://'),
  cover_card_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table cards.article_chapters (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references cards.articles (id) on delete cascade,
  position integer not null,
  title text not null default '',
  -- Markdown
  body text not null default '',
  updated_at timestamptz not null default now()
);
create index article_chapters_order on cards.article_chapters (article_id, position);

alter table cards.articles enable row level security;
alter table cards.article_chapters enable row level security;

create policy "members read articles" on cards.articles for select to authenticated
  using ((select cards.is_member()));
create policy "owner adds articles" on cards.articles for insert to authenticated
  with check ((select cards.is_owner()));
create policy "owner edits articles" on cards.articles for update to authenticated
  using ((select cards.is_owner())) with check ((select cards.is_owner()));
create policy "owner removes articles" on cards.articles for delete to authenticated
  using ((select cards.is_owner()));

create policy "members read chapters" on cards.article_chapters for select to authenticated
  using ((select cards.is_member()));
create policy "owner adds chapters" on cards.article_chapters for insert to authenticated
  with check ((select cards.is_owner()));
create policy "owner edits chapters" on cards.article_chapters for update to authenticated
  using ((select cards.is_owner())) with check ((select cards.is_owner()));
create policy "owner removes chapters" on cards.article_chapters for delete to authenticated
  using ((select cards.is_owner()));

grant select, insert, update, delete on cards.articles, cards.article_chapters to authenticated;
grant all on cards.articles, cards.article_chapters to service_role;
