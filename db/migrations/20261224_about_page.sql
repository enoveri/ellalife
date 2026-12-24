-- Ella's own wording for the About page (also used on the home page) and a photo for her story.
-- Only what she changes is stored in "about"; everything else uses the wording in lib/about.ts.
-- Additive only. ella.site_profile already has row level security, a policy and grants.
alter table ella.site_profile add column if not exists about jsonb not null default '{}' check (jsonb_typeof(about) = 'object');
alter table ella.site_profile add column if not exists story_mime text check (story_mime in ('image/jpeg', 'image/png', 'image/webp'));
alter table ella.site_profile add column if not exists story_data bytea check (story_data is null or octet_length(story_data) <= 600000);
