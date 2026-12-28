-- ظهور المنتجات المضافة من الإدارة في صفحة المنتجات عند المندوب، مع صورة كل منتج
-- آمن للتشغيل أكثر من مرة، ولا يغيّر أي بيانات موجودة
begin;
create table if not exists item_cards(
  key text primary key check(key<>''), code text, name text not null check(btrim(name)<>''), category text not null default '',
  image text check(image is null or (image like 'data:image/%' and length(image)<400000)),
  active boolean not null default true, created_at timestamptz not null default now());
alter table item_cards enable row level security;
revoke all on item_cards from anon;
grant select, insert, update, delete on item_cards to authenticated;
drop policy if exists admin_all on item_cards;
drop policy if exists rep_read on item_cards;
create policy admin_all on item_cards for all to authenticated using((select private.is_admin())) with check((select private.is_admin()));
create policy rep_read on item_cards for select to authenticated using((select private.my_seller()) is not null);
commit;
notify pgrst, 'reload schema';
select 'تم. المنتج الجديد سيظهر للمندوب' as "النتيجة";
