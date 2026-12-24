-- The shop is run from Studio: products, prices, stock and photos live here instead of in the code.
-- Safe to apply before the matching code: the old code never reads these columns.
alter table ella.products alter column stock drop not null;
alter table ella.products alter column stock drop default; -- null means Ella doesn't count this product
alter table ella.products add column if not exists featured boolean not null default false;
alter table ella.products add column if not exists photo_mime text check (photo_mime in ('image/jpeg', 'image/png', 'image/webp'));
alter table ella.products add column if not exists photo_data bytea check (photo_data is null or octet_length(photo_data) <= 600000);
alter table ella.products add column if not exists photo_at timestamptz not null default now();
alter table ella.products add column if not exists updated_at timestamptz not null default now();

-- What was bought keeps its name when Ella renames the product later.
alter table ella.order_items add column if not exists name text;
update ella.order_items i set name = p.name from ella.products p where p.id = i.product_id and i.name is null;

-- The 19 products already on the site stay on sale, with nothing counted yet.
update ella.products set status = 'Published', stock = null,
  description = case when description = 'Thoughtfully chosen everyday essential.' then '' else description end,
  featured = id in ('pineapple-vase', 'couple-sculpture', 'packing', 'slippers', 'candles', 'bathroom')
where status = 'Draft' and stock = 0;

-- Counted stock follows orders: a new order takes it (and fails if there isn't enough), an edited, cancelled
-- or restored order gives it back or takes it again. Ella's own edits are never refused, so they stop at 0.
create or replace function ella.order_item_stock() returns trigger language plpgsql set search_path to 'pg_catalog' as $$
declare cancelled boolean;
begin
  if tg_op = 'INSERT' then
    update ella.products set stock = stock - new.quantity where id = new.product_id and stock is not null and stock >= new.quantity;
    if not found and exists (select 1 from ella.products where id = new.product_id and stock is not null) then
      raise exception 'OUT_OF_STOCK' using errcode = 'P0001';
    end if;
    return new;
  end if;
  select o.status = 'Cancelled' into cancelled from ella.orders o where o.id = old.order_id;
  if coalesce(cancelled, false) then return coalesce(new, old); end if;
  update ella.products set stock = greatest(0, stock + old.quantity - case when tg_op = 'UPDATE' then new.quantity else 0 end)
    where id = old.product_id and stock is not null;
  return coalesce(new, old);
end $$;
create or replace trigger ella_order_item_stock after insert or delete or update of quantity on ella.order_items
  for each row execute function ella.order_item_stock();

create or replace function ella.order_status_stock() returns trigger language plpgsql set search_path to 'pg_catalog' as $$
begin
  update ella.products p set stock = greatest(0, p.stock + case when new.status = 'Cancelled' then i.quantity else -i.quantity end)
    from ella.order_items i where i.order_id = new.id and p.id = i.product_id and p.stock is not null;
  return new;
end $$;
create or replace trigger ella_order_status_stock after update of status on ella.orders
  for each row when ((old.status = 'Cancelled') <> (new.status = 'Cancelled')) execute function ella.order_status_stock();
