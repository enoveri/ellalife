-- A programme cover is either an uploaded picture (image) or a picture that ships with the site in public/course-art (file).
alter table ella.program_art add column if not exists file text check (file ~ '^[a-z0-9-]{1,60}[.]webp$');
alter table ella.program_art alter column image drop not null;
alter table ella.program_art drop constraint if exists program_art_one_source;
alter table ella.program_art add constraint program_art_one_source check (num_nonnulls(image, file) = 1);
