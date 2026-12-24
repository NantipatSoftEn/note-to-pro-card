-- Members sign in with an email and password. The cards-members Edge Function
-- creates their accounts and marks them with cards_member in app_metadata,
-- which users can't edit. Signing up with a member's address by oneself gives
-- no mark, so it does not let anyone in.
--
-- Accounts linked to Google keep access, because Google confirmed the address.
--
-- To undo, put is_member and is_owner of the earlier migrations back, then:
--   drop function cards.find_account(text); drop function cards.is_trusted();

create function cards.is_trusted() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' -> 'providers' ? 'google'
      or auth.jwt() -> 'app_metadata' -> 'cards_member' = 'true'::jsonb,
    false
  );
$$;
revoke execute on function cards.is_trusted() from public;
grant execute on function cards.is_trusted() to authenticated, service_role;

create or replace function cards.is_member() returns boolean
language sql stable security invoker set search_path = '' as $$
  select cards.is_trusted()
    and exists (
      select 1 from cards.members
      where email = lower(auth.jwt() ->> 'email')
    );
$$;

create or replace function cards.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select cards.is_trusted()
    and exists (
      select 1 from cards.members
      where email = lower(auth.jwt() ->> 'email') and is_owner
    );
$$;

-- Runs as its creator to read auth.users. Only the Edge Function may call it.
create function cards.find_account(address text)
returns table (id uuid, is_ours boolean)
language sql stable security definer set search_path = '' as $$
  select u.id,
    coalesce(u.raw_app_meta_data -> 'cards_member' = 'true'::jsonb, false)
  from auth.users u
  where lower(u.email) = lower(address);
$$;
revoke execute on function cards.find_account(text)
  from public, anon, authenticated;
grant execute on function cards.find_account(text) to service_role;
