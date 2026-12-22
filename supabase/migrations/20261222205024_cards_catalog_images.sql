-- Links to each card's picture. The pictures stay on the source site.
-- To undo: alter table cards.catalog drop column image_url, drop column image_full_url;
alter table cards.catalog
  add column image_url text, -- small picture
  add column image_full_url text; -- full-size picture
