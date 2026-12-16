-- Draft initialization for a NEW, dedicated Ella project. Review and test before applying.
begin;
create table public.profiles(user_id uuid primary key references auth.users(id) on delete cascade,name text not null check(char_length(name)<=120),created_at timestamptz not null default now());
create table public.products(id text primary key,name text not null,category text not null,description text not null default '',price bigint not null check(price>=0),stock integer not null default 0 check(stock>=0),image text,status text not null default 'Draft' check(status in ('Draft','Published','Archived')),created_at timestamptz not null default now());
create table public.events(id uuid primary key default gen_random_uuid(),title text not null,description text not null default '',starts_at timestamptz,location text,status text not null default 'Draft' check(status in ('Draft','Published','Archived')));
create table public.articles(id uuid primary key default gen_random_uuid(),title text not null,body text not null,status text not null default 'Draft' check(status in ('Draft','Published','Archived')));
create table public.assets(id uuid primary key default gen_random_uuid(),title text not null,storage_path text not null,created_at timestamptz not null default now());
create table public.newsletters(id uuid primary key default gen_random_uuid(),title text not null,subject text not null,body text not null,status text not null default 'Draft' check(status in ('Draft','Ready','Archived')));
create table public.subscribers(id uuid primary key default gen_random_uuid(),user_id uuid not null unique references auth.users(id) on delete cascade,email text not null,consented_at timestamptz not null default now());
create table public.orders(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete restrict,subtotal bigint not null check(subtotal>=0),status text not null default 'Processing' check(status in ('Processing','Confirmed','Dispatched','Delivered','Cancelled')),payment_status text not null default 'Pending' check(payment_status in ('Pending','Paid','Refunded')),delivery jsonb not null default '{}',created_at timestamptz not null default now());
create table public.order_items(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id) on delete cascade,product_id text not null references public.products(id) on delete restrict,quantity integer not null check(quantity between 1 and 99),unit_price bigint not null check(unit_price>=0));
create table public.plans(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,title text not null,steps jsonb not null default '[]',target_date date);
create index products_visibility_idx on public.products(status,category);
create index orders_owner_idx on public.orders(user_id,created_at desc);
create index order_items_order_idx on public.order_items(order_id);
create index plans_owner_idx on public.plans(user_id);
-- app_metadata is assigned by an authorized server/admin, never by client signup metadata.
do $$
declare t text;
begin
  foreach t in array array['profiles','products','events','articles','assets','newsletters','subscribers','orders','order_items','plans'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
    execute format('create policy admin_access on public.%I for all to authenticated using (((select auth.jwt())->''app_metadata''->>''ella_role'') = ''admin'') with check (((select auth.jwt())->''app_metadata''->>''ella_role'') = ''admin'')',t);
  end loop;
  foreach t in array array['products','events','articles'] loop
    execute format('grant select on public.%I to anon',t);
    execute format('create policy public_published on public.%I for select to anon,authenticated using (status = ''Published'')',t);
  end loop;
  foreach t in array array['profiles','plans','subscribers'] loop
    execute format('create policy owner_access on public.%I for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t);
  end loop;
end $$;
create policy read_own_orders on public.orders for select to authenticated using ((select auth.uid())=user_id);
create policy read_own_order_items on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and o.user_id=(select auth.uid())));
-- No customer insert/update policy for orders or prices. Order submission requires a
-- verified server-side transaction that reprices the cart, checks stock and ownership.
-- No payment-provider integration, fund custody, or live newsletter delivery is enabled.
commit;
