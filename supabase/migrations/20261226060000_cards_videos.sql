-- YouTube clips that members share with each other. Every member sees all of
-- them, changes their own, and the owner can remove any.
-- To undo: drop table cards.videos;

create table cards.videos (
  -- YouTube's own id, so that a clip can be added only once.
  video_id text primary key check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (title <> '' and char_length(title) <= 200),
  channel text not null default '' check (char_length(channel) <= 200),
  note text not null default '' check (char_length(note) <= 500),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  -- The clip stays when the account of the member is removed.
  added_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index videos_added_by on cards.videos (added_by);

alter table cards.videos enable row level security;

create policy "members read videos" on cards.videos for select to authenticated
  using ((select cards.is_member()));
create policy "members add videos" on cards.videos for insert to authenticated
  with check (added_by = (select auth.uid()) and (select cards.is_member()));
create policy "members edit own videos" on cards.videos for update to authenticated
  using (added_by = (select auth.uid()) and (select cards.is_member()))
  with check (added_by = (select auth.uid()) and (select cards.is_member()));
create policy "members remove own videos, owner any" on cards.videos for delete to authenticated
  using (
    (added_by = (select auth.uid()) and (select cards.is_member()))
    or (select cards.is_owner())
  );

grant select, delete on cards.videos to authenticated;
-- Who added a clip, and when, is set by the database only.
grant insert (video_id, title, channel, note, tags) on cards.videos to authenticated;
grant update (title, note, tags) on cards.videos to authenticated;
grant all on cards.videos to service_role;
