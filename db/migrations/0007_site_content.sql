-- Profile photos, blog, testimonials and the "Meet Ella" intro. Additive only.
-- Images are stored in the database like chat attachments: small, resized in
-- the browser before upload, with size and type checked here too.

create table if not exists ella.profile_photos (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  data bytea not null check (octet_length(data) <= 400000),
  updated_at timestamptz not null default now()
);

create table if not exists ella.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 1 and 150),
  excerpt text not null default '' check (length(excerpt) <= 300),
  body text not null default '' check (length(body) <= 50000),
  category text not null default '' check (length(category) <= 40),
  cover_mime text check (cover_mime in ('image/jpeg', 'image/png', 'image/webp')),
  cover_data bytea check (cover_data is null or octet_length(cover_data) <= 600000),
  author_id uuid references neon_auth."user"(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists blog_posts_published on ella.blog_posts (published_at desc) where published_at is not null;

-- Stories from members (submitted in the app, shown only once approved)
-- or entered by Ella from feedback she received elsewhere.
create table if not exists ella.testimonials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references neon_auth."user"(id) on delete set null,
  name text not null check (length(name) between 1 and 60),
  context text not null default '' check (length(context) <= 80),
  quote text not null check (length(quote) between 10 and 600),
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Hidden')),
  featured boolean not null default false,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references neon_auth."user"(id) on delete set null
);
create index if not exists testimonials_status on ella.testimonials (status, featured desc, created_at desc);

-- One row: the coach introduction on the landing page. Hidden until a bio is saved.
create table if not exists ella.site_profile (
  id boolean primary key default true check (id),
  coach_name text not null default 'Ella' check (length(coach_name) <= 80),
  headline text not null default '' check (length(headline) <= 160),
  bio text not null default '' check (length(bio) <= 2000),
  photo_mime text check (photo_mime in ('image/jpeg', 'image/png', 'image/webp')),
  photo_data bytea check (photo_data is null or octet_length(photo_data) <= 600000),
  updated_at timestamptz not null default now()
);
insert into ella.site_profile (id) values (true) on conflict do nothing;

alter table ella.profile_photos enable row level security;
alter table ella.blog_posts enable row level security;
alter table ella.testimonials enable row level security;
alter table ella.site_profile enable row level security;
drop policy if exists ella_profile_photos_server on ella.profile_photos;
create policy ella_profile_photos_server on ella.profile_photos for all to ella_app using (true) with check (true);
drop policy if exists ella_blog_posts_server on ella.blog_posts;
create policy ella_blog_posts_server on ella.blog_posts for all to ella_app using (true) with check (true);
drop policy if exists ella_testimonials_server on ella.testimonials;
create policy ella_testimonials_server on ella.testimonials for all to ella_app using (true) with check (true);
drop policy if exists ella_site_profile_server on ella.site_profile;
create policy ella_site_profile_server on ella.site_profile for all to ella_app using (true) with check (true);
grant select, insert, update, delete on ella.profile_photos, ella.blog_posts, ella.testimonials to ella_app;
grant select, update on ella.site_profile to ella_app;
