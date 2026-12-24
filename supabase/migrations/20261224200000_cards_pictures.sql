-- Card pictures live in our own storage. The old source refuses requests from
-- other sites, and pictures from optcgapi.com can't be drawn on shared images.
-- Anyone with a picture's link can open it, but only the service role can
-- list, add or change files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-pictures', 'card-pictures', true, 1048576, array['image/webp']);
