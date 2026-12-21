-- Ella database structure (schema `ella`, Neon project "ellalife").
-- Snapshot exported from production on 2026-12-16, including db/migrations/0001.
-- Reference only: change the database through new files in db/migrations/, then update this snapshot.
-- Users live in neon_auth."user" (managed by Neon Auth). The app connects as role ella_app;
-- every table has row-level security with a policy granting ella_app access.

-- ---------- People and access ----------
create table ella.profiles (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  display_name text not null default '',
  phone text,
  city text,
  created_at timestamptz not null default now(),
  community_email_notifications boolean not null default false,
  onboarding_completed_at timestamptz,
  interests jsonb not null default '[]',
  personal_intention text not null default '',
  country_code text,
  gender text,
  admin_onboarding_completed_at timestamptz,
  admin_position text not null default '',
  admin_security_acknowledged_at timestamptz,
  meeting_url text, -- the coach's reusable online room (0006_calendar.sql)
  constraint ella_profiles_country_code_format check (country_code is null or country_code ~ '^[A-Z]{2}$') not valid,
  constraint ella_profiles_gender_values check (gender is null or gender in ('Female','Male','Non-binary','Other','Prefer not to say')) not valid,
  constraint ella_profiles_meeting_url_https check (meeting_url is null or (meeting_url ~* '^https://' and length(meeting_url) <= 1000))
);

create table ella.admin_grants (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  granted_by uuid references neon_auth."user"(id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references neon_auth."user"(id) on delete set null
);

create table ella.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  target_id uuid,
  action text not null check (action in ('grant','revoke')),
  created_at timestamptz not null default now()
);

-- ---------- Goals and check-ins ----------
create table ella.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  title text not null,
  steps jsonb not null default '[]',
  target_date date,
  next_action text not null default '',
  completed_at timestamptz
);
create index ella_plans_owner on ella.plans (user_id);
create index ella_plans_user_idx on ella.plans (user_id, completed_at);

create table ella.daily_checkins (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  mood smallint check (mood between 1 and 5),
  energy smallint check (energy between 1 and 5),
  focus_plan_id uuid references ella.plans(id) on delete set null,
  note text not null default '' check (length(note) <= 1000),
  updated_at timestamptz,
  primary key (user_id, day)
);
-- Private coach notes about a client (see db/migrations/0004_checkins_and_clients.sql).
create table ella.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references neon_auth."user"(id) on delete cascade,
  author_id uuid not null,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index client_notes_client on ella.client_notes (client_id, created_at desc);

-- ---------- Goal consultations ----------
create table ella.goal_consultations (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null unique references ella.plans(id),
  user_id uuid not null references neon_auth."user"(id),
  goal_title text not null,
  goal_next_action text not null default '',
  goal_target_date date,
  category text not null check (category in ('Career & business','Discipline & habits','Personal growth','Wellness','Organization & planning','Relationships','Other')),
  context text not null,
  barriers text not null default '',
  desired_support text not null,
  preferred_format text not null check (preferred_format in ('Written guidance','Online consultation','Physical consultation','Flexible')),
  status text not null default 'Submitted' check (status in ('Submitted','In review','Action plan','Follow-up','Closed')),
  assigned_to uuid references neon_auth."user"(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  fee_ugx bigint check (fee_ugx is null or (fee_ugx > 0 and fee_ugx <= 100000000))
);
create index goal_consultations_inbox on ella.goal_consultations (status, updated_at desc);
create index goal_consultations_user on ella.goal_consultations (user_id, updated_at desc);

create table ella.consultation_messages (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references ella.goal_consultations(id),
  author_id uuid not null references neon_auth."user"(id),
  author_role text not null check (author_role in ('Member','Ella')),
  body text not null,
  kind text not null default 'Message' check (kind in ('Message','Update','Status')),
  created_at timestamptz not null default now(),
  reply_to uuid references ella.consultation_messages(id),
  attachment_name text,
  attachment_data bytea
);
create index consultation_messages_thread on ella.consultation_messages (consultation_id, created_at);

create table ella.consultation_actions (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references ella.goal_consultations(id),
  title text not null,
  details text not null default '',
  due_date date,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table ella.consultation_appointments (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references ella.goal_consultations(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue text not null,
  meeting_url text,
  status text not null default 'Proposed' check (status in ('Proposed','Confirmed','Reschedule requested','Cancelled','Completed')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- ---------- Programs ----------
create table ella.programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  duration_days integer not null check (duration_days > 0),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  price_ugx bigint not null default 0 check (price_ugx >= 0 and price_ugx <= 100000000)
);

create table ella.program_lessons (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references ella.programs(id),
  title text not null,
  body text not null,
  day integer not null check (day > 0),
  archived_at timestamptz
);

create table ella.program_sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references ella.programs(id),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue text not null,
  meeting_url text,
  cancelled_at timestamptz,
  check (ends_at > starts_at)
);
create index program_sessions_time on ella.program_sessions (program_id, starts_at);

create table ella.program_resources (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references ella.programs(id),
  lesson_id uuid references ella.program_lessons(id),
  title text not null,
  description text not null default '',
  kind text not null check (kind in ('PDF','Ebook','Worksheet','Asset','Video','Link')),
  file_name text,
  file_data bytea check (file_data is null or octet_length(file_data) <= 3145728),
  external_url text,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  check ((file_data is not null and external_url is null and file_name is not null) or (file_data is null and external_url is not null))
);
create index ella_program_resources_program on ella.program_resources (program_id, created_at);

create table ella.program_enrollments (
  program_id uuid not null references ella.programs(id),
  user_id uuid not null,
  enrolled_at timestamptz not null default now(),
  primary key (program_id, user_id)
);
create index program_enrollments_user on ella.program_enrollments (user_id);

create table ella.program_enrollment_requests (
  program_id uuid not null references ella.programs(id),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  price_ugx bigint not null,
  reference text not null default '',
  status text not null default 'Pending' check (status in ('Pending','Approved','Declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  primary key (program_id, user_id)
);

create table ella.program_progress (
  lesson_id uuid not null references ella.program_lessons(id),
  user_id uuid not null,
  completed_at timestamptz not null default now(),
  primary key (lesson_id, user_id)
);

create table ella.program_attendance (
  session_id uuid not null references ella.program_sessions(id),
  user_id uuid not null,
  recorded_at timestamptz not null default now(),
  verified boolean not null default false,
  primary key (session_id, user_id)
);

-- ---------- Chats and notifications ----------
create table ella.community_messages (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references ella.programs(id),
  user_id uuid not null,
  body text not null,
  attachment_name text,
  attachment_type text,
  attachment_data bytea,
  created_at timestamptz not null default now(),
  sender_name text not null default 'Ella member',
  reply_to uuid references ella.community_messages(id)
);
create index community_messages_room_time on ella.community_messages (program_id, created_at desc);

create table ella.chat_reads (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  room_key text not null,
  last_read_at timestamptz not null,
  primary key (user_id, room_key)
);

create table ella.community_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  email_status text not null default 'Not sent',
  action_path text
);
create index community_notifications_user_time on ella.community_notifications (user_id, created_at desc);

-- Added by migration 0001.
create table ella.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index push_subscriptions_user on ella.push_subscriptions (user_id);

create table ella.reminder_log (
  kind text not null,
  ref text not null,
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (kind, ref, user_id)
);

-- ---------- Shop and content ----------
-- Manual mobile money payments (see db/migrations/0003_manual_payments.sql).
create table ella.payment_settings (
  id boolean primary key default true check (id),
  mtn_number text not null default '', mtn_name text not null default '',
  airtel_number text not null default '', airtel_name text not null default '',
  instructions text not null default '',
  updated_at timestamptz not null default now(), updated_by uuid
);
create table ella.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id),
  kind text not null check (kind in ('program','consultation','order')),
  ref_id uuid not null,
  amount_ugx bigint not null check (amount_ugx > 0),
  network text not null check (network in ('MTN','Airtel')),
  payer_phone text not null,
  transaction_id text not null,
  status text not null default 'Submitted' check (status in ('Submitted','Confirmed','Rejected')),
  review_note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz, reviewed_by uuid
);
create index payments_status on ella.payments (status, created_at desc);
create index payments_ref on ella.payments (kind, ref_id, user_id);
create unique index payments_transaction_once on ella.payments (network, upper(transaction_id)) where status <> 'Rejected';
create unique index payments_one_open on ella.payments (kind, ref_id, user_id) where status = 'Submitted';

-- Private reflection journal (see db/migrations/0005_journal.sql). Admins only ever read rows with shared_at set.
create table ella.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  title text not null default '' check (length(title) <= 150),
  body text not null check (length(body) between 1 and 20000),
  prompt text not null default '' check (length(prompt) <= 300),
  plan_id uuid references ella.plans(id) on delete set null,
  shared_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_entries_user on ella.journal_entries (user_id, created_at desc);
create index journal_entries_shared on ella.journal_entries (user_id, shared_at desc) where shared_at is not null;

-- Private calendar subscription feeds (see db/migrations/0006_calendar.sql). The token is the credential for /api/calendar/feed/<token>.ics.
create table ella.calendar_feeds (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{40,}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create table ella.products (
  id text primary key,
  name text not null,
  category text not null,
  description text not null default '',
  price bigint not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  status text not null default 'Draft' check (status in ('Draft','Published','Archived')),
  created_at timestamptz not null default now()
);
create index ella_products_status_category on ella.products (status, category);

create table ella.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id),
  subtotal bigint not null check (subtotal >= 0),
  status text not null default 'Processing' check (status in ('Processing','Confirmed','Dispatched','Delivered','Cancelled')),
  payment_status text not null default 'Pending' check (payment_status in ('Pending','Paid','Refunded')),
  delivery jsonb not null default '{}',
  created_at timestamptz not null default now(),
  request_key uuid
);
create unique index ella_order_request_key on ella.orders (user_id, request_key);
create index ella_orders_owner on ella.orders (user_id, created_at desc);

create table ella.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references ella.orders(id) on delete cascade,
  product_id text not null references ella.products(id),
  quantity integer not null check (quantity >= 1 and quantity <= 99),
  unit_price bigint not null check (unit_price >= 0)
);
create index ella_order_items_order on ella.order_items (order_id);

create table ella.email_outbox (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references ella.orders(id),
  recipient text not null,
  kind text not null,
  status text not null default 'Pending',
  provider_id text,
  created_at timestamptz not null default now(),
  unique (order_id, kind)
);

create table ella.articles (id uuid primary key default gen_random_uuid(), title text not null, body text not null,
  status text not null default 'Draft' check (status in ('Draft','Published','Archived')));
create table ella.events (id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
  starts_at timestamptz, location text, status text not null default 'Draft' check (status in ('Draft','Published','Archived')));
create table ella.newsletters (id uuid primary key default gen_random_uuid(), title text not null, subject text not null, body text not null,
  status text not null default 'Draft' check (status in ('Draft','Ready','Archived')));
create table ella.assets (id uuid primary key default gen_random_uuid(), title text not null, bucket text not null, object_key text not null,
  content_type text, created_at timestamptz not null default now(), unique (bucket, object_key));
create table ella.subscribers (id uuid primary key default gen_random_uuid(), email text not null unique,
  consented_at timestamptz not null default now(), unsubscribed_at timestamptz);

-- ---------- Row-level security ----------
-- Every table above: `alter table ... enable row level security;` plus a policy for ella_app, e.g.
--   create policy ella_program_server on ella.programs for all to ella_app using (true) with check (true);
-- admin_audit and admin_grants allow ella_app select only. Changes to admins go through ella.set_admin().

-- ---------- Functions (all security definer, search_path pg_catalog) ----------
create or replace function ella.client_contact(actor uuid, target uuid) returns table(email text, joined timestamptz)
  language sql stable security definer set search_path to 'pg_catalog' as $$
  select u.email, u."createdAt" from neon_auth."user" u where u.id = target and ella.is_admin(actor)
$$;
create or replace function ella.user_exists(uid uuid) returns boolean language sql stable security definer set search_path to 'pg_catalog' as $$
  select exists (select 1 from neon_auth."user" u where u.id = uid)
$$;
-- ella_app cannot read neon_auth directly; use helpers like this one instead.

create or replace function ella.is_admin(actor uuid) returns boolean language sql stable security definer set search_path to 'pg_catalog' as $$
  select exists(select 1 from neon_auth."user" u where u.id=actor and u."emailVerified" and not coalesce(u.banned,false)
    and (lower(u.email) ~ '^[^@[:space:]]+@ellalife[.]org$' or lower(u.email)='ellalifeorg@gmail.com'
      or exists(select 1 from ella.admin_grants g where g.user_id=u.id and g.revoked_at is null))) $$;

create or replace function ella.account_entry(actor uuid)
  returns table(email_verified boolean, company_account boolean, is_admin boolean, customer_ready boolean, admin_ready boolean, blocked boolean)
  language sql stable security definer set search_path to 'pg_catalog' as $$
  select coalesce(u."emailVerified",false), (lower(u.email) ~ '^[^@[:space:]]+@ellalife[.]org$' or lower(u.email)='ellalifeorg@gmail.com'),
    ella.is_admin(u.id), p.onboarding_completed_at is not null, p.admin_onboarding_completed_at is not null, coalesce(u.banned,false)
  from neon_auth."user" u left join ella.profiles p on p.user_id=u.id where u.id=actor $$;

create or replace function ella.consultation_admin_recipients() returns table(user_id uuid)
  language sql stable security definer set search_path to 'pg_catalog' as $$ select u.id from neon_auth."user" u where ella.is_admin(u.id) $$;

-- Emails only go to members who opted in, are verified, not banned, and only once per notification.
create or replace function ella.notification_recipients(ids uuid[]) returns table(notification_id uuid, email text)
  language sql security definer set search_path to 'pg_catalog' as $$
  select n.id,u.email from ella.community_notifications n join ella.profiles p on p.user_id=n.user_id join neon_auth."user" u on u.id=n.user_id
  where n.id=any(ids) and p.community_email_notifications and u."emailVerified" and not coalesce(u.banned,false) and n.email_status='Not sent' limit 100 $$;

-- ella.list_users(actor, search, page_offset) and ella.set_admin(actor, target, promote): admin-only user listing and
-- role changes with audit logging; both raise 'Forbidden' unless ella.is_admin(actor). See production for full bodies.

-- When an admin finishes admin onboarding, notify them of open consultations.
-- trigger ella_consultations_admin_inbox after insert or update of admin_onboarding_completed_at on ella.profiles
--   for each row execute function ella.notify_admin_pending_consultations();

alter table ella.programs add column self_paced boolean not null default false;
create table ella.program_modules (
 id uuid primary key default gen_random_uuid(),
 program_id uuid not null references ella.programs(id),
 title text not null check(length(title) between 1 and 150),
 position integer not null check(position > 0),
 unique(program_id,id)
);
alter table ella.program_lessons
 add column module_id uuid,
 add column position integer not null default 1 check(position>0),
 add column blocks jsonb not null default '[]' check(jsonb_typeof(blocks)='array'),
 add foreign key(program_id,module_id) references ella.program_modules(program_id,id);
create table ella.lesson_responses (
 user_id uuid not null references neon_auth."user"(id) on delete cascade,
 lesson_id uuid not null references ella.program_lessons(id),
 answers jsonb not null check(jsonb_typeof(answers)='object'),
 updated_at timestamptz not null default now(),
 primary key(user_id,lesson_id)
);
alter table ella.lesson_responses enable row level security;
alter table ella.program_modules enable row level security;
