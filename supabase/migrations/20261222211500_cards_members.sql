-- Only listed Google accounts can use the card app. The Supabase project also
-- serves another app, so being signed in is not enough on its own.
--
-- To let someone in, add their Google address in lower case:
--   insert into cards.members (email) values ('name@example.com');
--
-- To undo, put the policies of the earlier migrations back, then:
--   drop function cards.is_member(); drop table cards.members;
--   alter table cards.catalog drop column release_date;

create table cards.members (
  email text primary key check (email = lower(btrim(email))),
  added_at timestamptz not null default now()
);

alter table cards.members enable row level security;

-- Users can see their own entry only. The list is edited in the dashboard.
create policy "read own membership" on cards.members for select to authenticated
  using (email = lower((select auth.jwt()) ->> 'email'));
grant select on cards.members to authenticated;
grant all on cards.members to service_role;

create function cards.is_member() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' -> 'providers' ? 'google', false)
    and exists (
      select 1 from cards.members
      where email = lower(auth.jwt() ->> 'email')
    );
$$;

revoke execute on function cards.is_member() from public;
grant execute on function cards.is_member() to authenticated, service_role;

drop policy "read catalog" on cards.catalog;
create policy "members read catalog" on cards.catalog for select to authenticated
  using ((select cards.is_member()));

alter policy "own notes" on cards.notes
  using (user_id = (select auth.uid()) and (select cards.is_member()))
  with check (user_id = (select auth.uid()) and (select cards.is_member()));
alter policy "own decks" on cards.decks
  using (user_id = (select auth.uid()) and (select cards.is_member()))
  with check (user_id = (select auth.uid()) and (select cards.is_member()));
alter policy "own custom cards" on cards.custom_cards
  using (user_id = (select auth.uid()) and (select cards.is_member()))
  with check (user_id = (select auth.uid()) and (select cards.is_member()));

-- Cards with a later date than today get a spoiler badge in the app.
alter table cards.catalog add column release_date date;
update cards.catalog set release_date = '2027-01-29' where set_id = 'EB06';
