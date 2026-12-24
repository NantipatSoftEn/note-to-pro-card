-- Points each card at its picture in the card-pictures bucket (file name:
-- card number + .webp). Cards without a file there keep their old link.
-- Upload the files first. The link update can be run again after adding files.
--
-- To undo:
--   update cards.catalog c
--     set image_url = o.image_url, image_full_url = o.image_full_url
--     from cards.catalog_old_pictures o where o.id = c.id;
--   drop table cards.catalog_old_pictures;

-- The links as they were. Only the service role can read them.
create table cards.catalog_old_pictures as
  select id, image_url, image_full_url from cards.catalog;
alter table cards.catalog_old_pictures add primary key (id);
alter table cards.catalog_old_pictures enable row level security;
revoke all on cards.catalog_old_pictures from anon, authenticated;

update cards.catalog c
set image_url = 'https://fkzvwsrtpaklawsqsjzf.supabase.co/storage/v1/object/public/card-pictures/' || o.name,
    image_full_url = null
from storage.objects o
where o.bucket_id = 'card-pictures' and o.name = c.id || '.webp';
