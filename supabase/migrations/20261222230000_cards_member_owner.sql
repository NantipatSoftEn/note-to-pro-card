-- Lets the owner of the site add and remove members from the app. Other members
-- still see only their own entry.
--
-- The only member at the time of the migration becomes the owner. To choose the
-- owner by hand:
--   update cards.members set is_owner = true where email = 'name@example.com';
--
-- To undo:
--   drop policy "owner adds members" on cards.members;
--   drop policy "owner removes members" on cards.members;
--   alter policy "read own membership" on cards.members
--     using (email = lower((select auth.jwt()) ->> 'email'));
--   revoke insert (email), delete on cards.members from authenticated;
--   drop function cards.is_owner(); alter table cards.members drop column is_owner;

alter table cards.members add column is_owner boolean not null default false;

update cards.members set is_owner = true
  where (select count(*) from cards.members) = 1;

-- Runs as its creator, because a policy on members can't read members itself.
-- It only tells callers about their own account.
create function cards.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' -> 'providers' ? 'google', false)
    and exists (
      select 1 from cards.members
      where email = lower(auth.jwt() ->> 'email') and is_owner
    );
$$;

revoke execute on function cards.is_owner() from public;
grant execute on function cards.is_owner() to authenticated, service_role;

alter policy "read own membership" on cards.members
  using (
    email = lower((select auth.jwt()) ->> 'email')
    or (select cards.is_owner())
  );

-- Only the address can be written, so nobody can become an owner from the app.
-- The owner's own entry can't be removed, which would lock everybody out.
grant insert (email), delete on cards.members to authenticated;
create policy "owner adds members" on cards.members for insert to authenticated
  with check ((select cards.is_owner()));
create policy "owner removes members" on cards.members for delete to authenticated
  using ((select cards.is_owner()) and not is_owner);
