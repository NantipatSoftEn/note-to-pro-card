-- Links that let people without an account read an article. Only the owner makes
-- them. Whoever has the token reads through the two functions below; the tables
-- themselves stay closed to them.
-- To undo: drop function cards.shared_article(text);
--   drop function cards.shared_chapter(text, uuid);
--   drop table cards.article_shares; revoke usage on schema cards from anon;

create table cards.article_shares (
  article_id uuid primary key references cards.articles (id) on delete cascade,
  -- 122 random bits. Sharing again after a stop makes a new row and token.
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  -- False opens the first chapter only.
  whole boolean not null default false,
  created_at timestamptz not null default now()
);

alter table cards.article_shares enable row level security;

create policy "owner reads shares" on cards.article_shares for select to authenticated
  using ((select cards.is_owner()));
create policy "owner adds shares" on cards.article_shares for insert to authenticated
  with check ((select cards.is_owner()));
create policy "owner edits shares" on cards.article_shares for update to authenticated
  using ((select cards.is_owner())) with check ((select cards.is_owner()));
create policy "owner removes shares" on cards.article_shares for delete to authenticated
  using ((select cards.is_owner()));

-- The token is made here and never chosen or changed by the site.
grant select, delete, insert (article_id, whole), update (whole)
  on cards.article_shares to authenticated;
grant all on cards.article_shares to service_role;

-- Both functions run as their creator, because visitors can't read the tables.
-- The token is the permission. Null when it is unknown.

-- The article and its table of contents. Closed chapters show their title only.
create function cards.shared_article(share_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id,
    'title', a.title,
    'summary', a.summary,
    'source_url', a.source_url,
    'cover_url', (
      select coalesce(c.image_full_url, c.image_url)
      from cards.catalog c where c.id = a.cover_card_id
    ),
    'chapters', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', ch.id, 'title', ch.title, 'position', ch.position,
          'open', s.whole or ch.place = 1
        ) order by ch.place
      )
      from (
        select id, title, position,
          row_number() over (order by position, id) as place
        from cards.article_chapters where article_id = a.id
      ) ch
    ), '[]'::jsonb)
  )
  from cards.article_shares s
  join cards.articles a on a.id = s.article_id
  where s.token = share_token;
$$;

-- One open chapter, with the catalog rows of the cards it shows.
create function cards.shared_chapter(share_token text, chapter_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', ch.id,
    'title', ch.title,
    'body', ch.body,
    'cards', coalesce((
      select jsonb_agg(to_jsonb(c) - 'imported_at' order by c.id)
      from cards.catalog c
      where c.id in (
        select m[1] from regexp_matches(ch.body, '\]\(([A-Z]+\d*-\d+)\)', 'g') m
      )
    ), '[]'::jsonb)
  )
  from cards.article_shares s
  join cards.article_chapters ch on ch.article_id = s.article_id
  where s.token = share_token
    and ch.id = chapter_id
    and (s.whole or ch.id = (
      select f.id from cards.article_chapters f
      where f.article_id = s.article_id order by f.position, f.id limit 1
    ));
$$;

revoke execute on function cards.shared_article(text), cards.shared_chapter(text, uuid)
  from public;
grant execute on function cards.shared_article(text), cards.shared_chapter(text, uuid)
  to anon, authenticated, service_role;

-- Visitors need the schema to call the functions. No table is granted to them.
grant usage on schema cards to anon;
