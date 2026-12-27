-- نظام وسام سمارت 2027: قاعدة البيانات
-- الصق الملف كاملًا في Supabase > SQL Editor ثم Run. يُشغَّل مرة واحدة على مشروع جديد. فيه الجداول والصلاحيات ومهام الخطة.
begin;
create schema if not exists private;

create or replace function private.today() returns date language sql stable as $$ select (now() at time zone 'Asia/Riyadh')::date $$;
create or replace function private.norm(t text) returns text language sql immutable as $$
  select btrim(regexp_replace(translate(regexp_replace(lower(coalesce(t,'')), '[ًٌٍَُِّْـ]', '', 'g'), 'أإآةى', 'اااهي'), '\s+', ' ', 'g')) $$;
create or replace function private.money(n numeric) returns text language sql immutable as $$ select rtrim(to_char(n,'FM999,999,999,990.##'),'.') || ' ر.س' $$;

-- ===== الجداول =====
create table branches(
  id int generated always as identity primary key,
  name text not null check(btrim(name)<>''), warehouse text not null default '',
  active boolean not null default true);
create unique index branches_name on branches(private.norm(name));

-- أرقام لا يراها المندوب
create table branch_finance(branch_id int primary key references branches on delete cascade, expense_budget numeric(14,2) not null default 0 check(expense_budget>=0), sales_2026 numeric(14,2) check(sales_2026>=0));

create table profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check(username ~ '^[a-z0-9._]{3,20}$'),
  full_name text not null, role text not null default 'rep' check(role in('admin','rep')),
  active boolean not null default true, created_at timestamptz not null default now());

-- جهة البيع: مندوب له حساب، أو معرض بدون حساب
create table sellers(
  id int generated always as identity primary key, name text not null check(btrim(name)<>''),
  branch_id int not null references branches, user_id uuid unique references profiles on delete set null,
  active boolean not null default true);
create index on sellers(branch_id);

create table customers(
  id uuid primary key default gen_random_uuid(), name text not null check(btrim(name)<>''),
  phone text, city text, branch_id int not null references branches, seller_id int references sellers,
  opening_balance numeric(14,2) not null default 0, opening_date date not null default private.today(),
  credit_limit numeric(14,2) not null default 0 check(credit_limit>=0),
  rating text check(rating in('good','late','bad')), active boolean not null default true,
  created_at timestamptz not null default now());
create unique index customers_name on customers(branch_id, private.norm(name));
create index on customers(seller_id);

create table branch_targets(branch_id int references branches, month date check(extract(day from month)=1),
  sales numeric(14,2) not null default 0 check(sales>=0), collection numeric(14,2) not null default 0 check(collection>=0), visits int not null default 0 check(visits>=0),
  primary key(branch_id,month));
create table seller_targets(seller_id int references sellers, month date check(extract(day from month)=1),
  sales numeric(14,2) not null default 0 check(sales>=0), collection numeric(14,2) not null default 0 check(collection>=0), visits int not null default 0 check(visits>=0),
  primary key(seller_id,month));

create table sales(id uuid primary key default gen_random_uuid(), date date not null default private.today(),
  customer_id uuid not null references customers, branch_id int not null references branches, seller_id int not null references sellers,
  amount numeric(14,2) not null check(amount>0), pay text not null check(pay in('cash','credit')), invoice_no text, note text,
  created_by uuid default auth.uid(), created_at timestamptz not null default now());
create unique index sales_invoice on sales(invoice_no) where invoice_no is not null;
create index on sales(date); create index on sales(customer_id); create index on sales(seller_id,date);

create table returns(id uuid primary key default gen_random_uuid(), date date not null default private.today(),
  customer_id uuid not null references customers, branch_id int not null references branches, seller_id int not null references sellers,
  item text not null, reason text not null check(reason in('defect','unsold','wrong','damage')),
  comp text not null check(comp in('balance','exchange','cash')), status text not null default 'check' check(status in('check','stock','scrap')),
  amount numeric(14,2) not null check(amount>0), created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on returns(date); create index on returns(customer_id); create index on returns(seller_id,date);

create table expenses(id uuid primary key default gen_random_uuid(), date date not null default private.today(), branch_id int not null references branches,
  category text not null, title text not null, amount numeric(14,2) not null check(amount>0),
  created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on expenses(date);

create table visits(id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  customer_id uuid not null references customers, branch_id int not null references branches, seller_id int not null references sellers,
  outcomes text[] not null check(cardinality(outcomes)>0 and outcomes <@ array['order','paid','closed','none']), note text, next_visit date,
  created_by uuid default auth.uid());
create index on visits(seller_id,at); create index on visits(customer_id,at);

create table collections(id uuid primary key default gen_random_uuid(), date date not null default private.today(),
  customer_id uuid not null references customers, branch_id int not null references branches, seller_id int not null references sellers,
  amount numeric(14,2) not null check(amount>0), method text not null check(method in('cash','transfer','pos')), note text,
  visit_id uuid references visits on delete set null, created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on collections(date); create index on collections(customer_id); create index on collections(seller_id,date);

create table tasks(id uuid primary key default gen_random_uuid(), kind text not null check(kind in('visit','collect','followup')),
  customer_id uuid not null references customers, seller_id int not null references sellers, amount numeric(14,2) check(amount>0),
  due date not null default private.today(), note text, status text not null default 'open' check(status in('open','done')), done_at timestamptz,
  created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index on tasks(seller_id,status,due); create index on tasks(customer_id);

create table plan_items(id int generated always as identity primary key, quarter int not null check(quarter between 1 and 4), title text not null, owner text not null default '', timing text not null default '', sort int not null default 0);
create table plan_steps(id int generated always as identity primary key, item_id int not null references plan_items on delete cascade, title text not null, due date, timing text, done boolean not null default false, done_at timestamptz, sort int not null default 0);
create table goals(id int generated always as identity primary key, title text not null, baseline text not null default '', target text not null, current text not null default '', auto text, sort int not null default 0);

create table items(id int generated always as identity primary key, name text not null, class text not null default 'new' check(class in('fast','medium','slow','dead','new')));
create unique index items_name on items(private.norm(name));
create table stock(item_id int references items on delete cascade, branch_id int references branches, qty int not null default 0 check(qty>=0), min_qty int not null default 0 check(min_qty>=0), primary key(item_id,branch_id));
create table channels(id int generated always as identity primary key, name text not null, source text not null default '');
create table channel_months(channel_id int references channels on delete cascade, month date check(extract(day from month)=1), sales numeric(14,2) not null default 0, on_time numeric(5,2) check(on_time between 0 and 100), cancelled int not null default 0, primary key(channel_id,month));

create table notifications(id bigint generated always as identity primary key, kind text not null check(kind in('collect','visit','task','order','late','login')),
  seller_id int references sellers, title text not null, body text not null default '', amount numeric(14,2),
  dedupe text unique, created_at timestamptz not null default now(), read_at timestamptz, pushed_at timestamptz);
create index on notifications(created_at desc); create index on notifications(id) where read_at is null; create index on notifications(id) where pushed_at is null;
create table notify_settings(user_id uuid primary key references profiles on delete cascade, kinds text[] not null default array['collect','visit','task','order','late'], min_amount numeric(14,2) not null default 0, sound text not null default 'ring');
create table push_subs(endpoint text primary key check(endpoint like 'https://%'), user_id uuid not null default auth.uid() references profiles on delete cascade, p256dh text not null, auth text not null, created_at timestamptz not null default now());
create table app_secrets(key text primary key, value jsonb not null);

-- ===== من المستخدم؟ =====
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and active) $$;
create or replace function private.my_seller() returns int language sql stable security definer set search_path='' as
$$ select s.id from public.sellers s join public.profiles p on p.id=s.user_id where p.id=auth.uid() and p.active and p.role='rep' and s.active $$;
create or replace function private.owns(c uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.customers where id=c and seller_id=private.my_seller()) $$;

-- ===== الصلاحيات =====
do $$ declare t text; begin
  foreach t in array array['branches','branch_finance','profiles','sellers','customers','branch_targets','seller_targets','sales','returns','expenses','visits','collections','tasks','plan_items','plan_steps','goals','items','stock','channels','channel_months','notifications','notify_settings','push_subs','app_secrets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    if t not in('app_secrets','profiles','notify_settings','push_subs') then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format('create policy admin_all on public.%I for all to authenticated using((select private.is_admin())) with check((select private.is_admin()))', t);
    end if;
  end loop; end $$;
grant select on profiles to authenticated;
grant update(full_name) on profiles to authenticated;
create policy read_self on profiles for select to authenticated using(id=(select auth.uid()) or (select private.is_admin()));
create policy admin_edit on profiles for update to authenticated using((select private.is_admin())) with check((select private.is_admin()));
grant select, insert, update, delete on notify_settings, push_subs to authenticated;
create policy own on notify_settings for all to authenticated using(user_id=(select auth.uid()) and (select private.is_admin())) with check(user_id=(select auth.uid()) and (select private.is_admin()));
create policy own on push_subs for all to authenticated using(user_id=(select auth.uid()) and (select private.is_admin())) with check(user_id=(select auth.uid()) and (select private.is_admin()));

-- المندوب يرى ما يخصه فقط
create policy rep_read on branches for select to authenticated using((select private.my_seller()) is not null);
create policy rep_read on sellers for select to authenticated using(id=(select private.my_seller()));
create policy rep_read on customers for select to authenticated using(seller_id=(select private.my_seller()));
create policy rep_read on seller_targets for select to authenticated using(seller_id=(select private.my_seller()));
create policy rep_read on sales for select to authenticated using(seller_id=(select private.my_seller()) or private.owns(customer_id));
create policy rep_read on returns for select to authenticated using(seller_id=(select private.my_seller()) or private.owns(customer_id));
create policy rep_read on visits for select to authenticated using(seller_id=(select private.my_seller()) or private.owns(customer_id));
create policy rep_read on collections for select to authenticated using(seller_id=(select private.my_seller()) or private.owns(customer_id));
create policy rep_read on tasks for select to authenticated using(seller_id=(select private.my_seller()));
-- ويسجل الزيارات والتحصيل لعملائه، ويعلّم مهامه
create policy rep_add on visits for insert to authenticated with check(seller_id=(select private.my_seller()) and private.owns(customer_id));
create policy rep_add on collections for insert to authenticated with check(seller_id=(select private.my_seller()) and private.owns(customer_id));
create policy rep_add on tasks for insert to authenticated with check(seller_id=(select private.my_seller()) and private.owns(customer_id));
create policy rep_done on tasks for update to authenticated using(seller_id=(select private.my_seller())) with check(seller_id=(select private.my_seller()));

-- ===== ضبط البيانات عند الإدخال =====
create or replace function private.stamp() returns trigger language plpgsql security definer set search_path='' as $$
declare c record; begin
  select branch_id, seller_id into c from public.customers where id=new.customer_id;
  if not found then raise exception 'customer_missing'; end if;
  new.branch_id := c.branch_id; new.created_by := auth.uid();
  if not private.is_admin() then
    new.seller_id := private.my_seller();
    if tg_table_name='visits' then new.at := now(); else new.date := private.today(); end if;
  else new.seller_id := coalesce(new.seller_id, c.seller_id); end if;
  if new.seller_id is null then raise exception 'no_seller'; end if;
  return new; end $$;
create trigger stamp before insert on visits for each row execute function private.stamp();
create trigger stamp before insert on collections for each row execute function private.stamp();

create or replace function private.seller_branch() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.seller_id is not null and not exists(select 1 from public.sellers where id=new.seller_id and branch_id=new.branch_id) then raise exception 'seller_branch'; end if;
  return new; end $$;
create trigger chk before insert or update of seller_id, branch_id on customers for each row execute function private.seller_branch();
create trigger chk before insert or update of seller_id, branch_id on sales for each row execute function private.seller_branch();
create trigger chk before insert or update of seller_id, branch_id on returns for each row execute function private.seller_branch();

create or replace function private.task_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then new.created_by := auth.uid(); if not private.is_admin() then new.status:='open'; new.done_at:=null; end if; return new; end if;
  if not private.is_admin() and (new.kind,new.customer_id,new.seller_id,new.amount,new.due,new.note,new.created_by,new.created_at) is distinct from (old.kind,old.customer_id,old.seller_id,old.amount,old.due,old.note,old.created_by,old.created_at)
    then raise exception 'not_allowed'; end if;
  if new.status is distinct from old.status then new.done_at := case when new.status='done' then now() end; end if;
  return new; end $$;
create trigger guard before insert or update on tasks for each row execute function private.task_guard();

create or replace function private.step_done() returns trigger language plpgsql set search_path='' as $$ begin new.done_at := case when new.done then coalesce(old.done_at,now()) end; return new; end $$;
create trigger d before update of done on plan_steps for each row execute function private.step_done();

-- ===== الإشعارات =====
create or replace function private.notify_event() returns trigger language plpgsql security definer set search_path='' as $$
declare s text; c text; k text; r text; begin
  if private.is_admin() then return new; end if;
  select name into s from public.sellers where id=new.seller_id;
  select name into c from public.customers where id=new.customer_id;
  if tg_table_name='collections' then
    insert into public.notifications(kind,seller_id,title,body,amount) values('collect',new.seller_id, s||' حصّل '||private.money(new.amount)||' من '||c,
      case new.method when 'cash' then 'كاش' when 'transfer' then 'تحويل' else 'شبكة' end||coalesce('، '||nullif(btrim(new.note),''),''), new.amount);
  elsif tg_table_name='visits' then
    k := case when 'order'=any(new.outcomes) then 'order' else 'visit' end;
    r := (select string_agg(case o when 'order' then 'أخذ طلبًا' when 'paid' then 'حصّل مبلغًا' when 'closed' then 'المحل مغلق' else 'لم يشترِ' end,'، ') from unnest(new.outcomes) o);
    insert into public.notifications(kind,seller_id,title,body) values(k,new.seller_id, s||case k when 'order' then ' أخذ طلبًا من ' else ' زار ' end||c, r||coalesce('. الملاحظة: '||nullif(btrim(new.note),''),''));
  elsif new.status is distinct from old.status then
    insert into public.notifications(kind,seller_id,title,body) values('task',new.seller_id, s||case new.status when 'done' then ' أنجز مهمة: ' else ' أعاد فتح مهمة: ' end||case new.kind when 'visit' then 'زيارة ' when 'collect' then 'تحصيل من ' else 'متابعة ' end||c, 'موعدها '||to_char(new.due,'YYYY-MM-DD'));
  end if; return new; end $$;
create trigger notify after insert on collections for each row execute function private.notify_event();
create trigger notify after insert on visits for each row execute function private.notify_event();
create trigger notify after update of status on tasks for each row execute function private.notify_event();

create or replace function check_overdue() returns void language sql security definer set search_path='' as $$
  insert into public.notifications(kind,seller_id,title,body,dedupe)
  select 'late',t.seller_id,'تأخرت مهمة '||s.name||': '||case t.kind when 'visit' then 'زيارة ' when 'collect' then 'تحصيل من ' else 'متابعة ' end||c.name,'موعدها كان '||to_char(t.due,'YYYY-MM-DD'),'late:'||t.id
  from public.tasks t join public.sellers s on s.id=t.seller_id join public.customers c on c.id=t.customer_id
  where t.status='open' and t.due<private.today() and s.active and (private.is_admin() or private.my_seller() is not null)
  on conflict(dedupe) do nothing $$;

create or replace function log_presence(p_event text) returns void language plpgsql security definer set search_path='' as $$
declare s record; begin
  select * into s from public.sellers where id=private.my_seller(); if not found then return; end if;
  if p_event not in('in','out','open') then raise exception 'bad_event'; end if;
  insert into public.notifications(kind,seller_id,title,dedupe) values('login',s.id, s.name||case p_event when 'in' then ' دخل النظام' when 'out' then ' خرج من النظام' else ' فتح النظام' end,
    case when p_event='open' then 'open:'||s.id||':'||private.today() end) on conflict(dedupe) do nothing; end $$;

-- ===== تسجيل زيارة كاملة من جوال المندوب (عملية واحدة) =====
create or replace function log_visit(p_id uuid, p_customer uuid, p_outcomes text[], p_amount numeric default null, p_method text default null, p_note text default null, p_next date default null)
returns void language plpgsql security invoker set search_path='' as $$
declare me int := private.my_seller(); begin
  if me is null then raise exception 'not_allowed'; end if;
  if exists(select 1 from public.visits where id=p_id) then return; end if;  -- إعادة إرسال بعد انقطاع الشبكة
  if ('paid'=any(p_outcomes)) <> (coalesce(p_amount,0)>0) then raise exception 'amount_needed'; end if;
  insert into public.visits(id,customer_id,seller_id,branch_id,outcomes,note,next_visit) values(p_id,p_customer,me,0,p_outcomes,nullif(btrim(p_note),''),p_next);
  if coalesce(p_amount,0)>0 then
    insert into public.collections(id,customer_id,seller_id,branch_id,amount,method,note,visit_id) values(p_id,p_customer,me,0,p_amount,p_method,nullif(btrim(p_note),''),p_id);
    update public.tasks set status='done' where seller_id=me and customer_id=p_customer and status='open' and kind='collect' and due<=private.today() and coalesce(amount,0)<=p_amount;
  end if;
  if not 'closed'=any(p_outcomes) then
    update public.tasks set status='done' where seller_id=me and customer_id=p_customer and status='open' and kind in('visit','followup') and due<=private.today();
  end if;
  if p_next is not null and not exists(select 1 from public.tasks where seller_id=me and customer_id=p_customer and status='open' and kind='visit') then
    insert into public.tasks(kind,customer_id,seller_id,due) values('visit',p_customer,me,p_next);
  end if; end $$;

-- ===== التارقت =====
create or replace function save_targets(p_month date, p_rows jsonb, p_rest boolean default false) returns void language plpgsql security invoker set search_path='' as $$
declare b jsonb; s jsonb; m date; k text; begin
  if not private.is_admin() then raise exception 'not_allowed'; end if;
  for b in select * from jsonb_array_elements(p_rows) loop
    if jsonb_array_length(b->'sellers')>0 then
      foreach k in array array['sales','collection','visits'] loop
        if (select sum((x->>k)::numeric) from jsonb_array_elements(b->'sellers') x) <> (b->>k)::numeric then raise exception 'targets_mismatch'; end if;
      end loop; end if;
  end loop;
  for m in select g::date from generate_series(p_month, case when p_rest then make_date(extract(year from p_month)::int,12,1) else p_month end, interval '1 month') g loop
    for b in select * from jsonb_array_elements(p_rows) loop
      insert into public.branch_targets values((b->>'branch_id')::int,m,(b->>'sales')::numeric,(b->>'collection')::numeric,(b->>'visits')::int)
        on conflict(branch_id,month) do update set sales=excluded.sales,collection=excluded.collection,visits=excluded.visits;
      delete from public.seller_targets t using public.sellers x where x.id=t.seller_id and x.branch_id=(b->>'branch_id')::int and t.month=m;
      for s in select * from jsonb_array_elements(b->'sellers') loop
        insert into public.seller_targets values((s->>'seller_id')::int,m,(s->>'sales')::numeric,(s->>'collection')::numeric,(s->>'visits')::int);
      end loop; end loop; end loop; end $$;

create or replace function transfer_customers(p_from int, p_to int) returns int language plpgsql security invoker set search_path='' as $$
declare n int; begin
  if not private.is_admin() then raise exception 'not_allowed'; end if;
  if p_from=p_to then return 0; end if;
  update public.customers set seller_id=p_to where seller_id=p_from; get diagnostics n=row_count;
  update public.tasks set seller_id=p_to where seller_id=p_from and status='open'; return n; end $$;

-- ===== أرصدة العملاء وأعمار الديون =====
create view customer_balances with(security_invoker=true) as
with d as (
  select customer_id, date, amount, id from sales where pay='credit'
  union all select id, opening_date, opening_balance, id from customers where opening_balance>0),
bal as (
  select c.id, least(c.opening_balance,0) + coalesce((select sum(amount) from d where d.customer_id=c.id),0)
    - coalesce((select sum(amount) from returns r where r.customer_id=c.id and r.comp<>'cash'),0)
    - coalesce((select sum(amount) from collections k where k.customer_id=c.id),0) as balance from customers c),
parts as (
  select d.customer_id, private.today()-d.date as age, greatest(0, least(d.amount, b.balance - coalesce(sum(d.amount) over(partition by d.customer_id order by d.date desc, d.id rows between unbounded preceding and 1 preceding),0))) as p
  from d join bal b on b.id=d.customer_id),
ag as (select customer_id, sum(p) filter(where age<=30) a30, sum(p) filter(where age between 31 and 60) a60, sum(p) filter(where age between 61 and 90) a90, sum(p) filter(where age>90) a99, max(age) filter(where p>0) oldest from parts group by 1)
select c.*, b.balance, coalesce(ag.a30,0) a30, coalesce(ag.a60,0) a60, coalesce(ag.a90,0) a90, coalesce(ag.a99,0) a99, ag.oldest as oldest_days,
  coalesce(c.rating, case when ag.oldest>90 then 'bad' when ag.oldest>30 then 'late' else 'good' end) as grade,
  (select max(at) from visits v where v.customer_id=c.id) as last_visit
from customers c join bal b on b.id=c.id left join ag on ag.customer_id=c.id;

-- ===== التحليلات =====
-- m = رقم الشهر، و 0 = ديسمبر السنة السابقة. net_d = حتى نفس يوم الشهر الحالي للمقارنة العادلة
create or replace function dashboard(p_year int) returns jsonb language sql stable security invoker set search_path='' as $$
with p as (select make_date(p_year-1,12,1) f, make_date(p_year,12,31) t, make_date(p_year,1,1) y0, extract(day from private.today())::int dd),
sa as (select s.*, case when s.date<p.y0 then 0 else extract(month from s.date)::int end m from public.sales s,p where s.date between p.f and p.t),
re as (select r.*, case when r.date<p.y0 then 0 else extract(month from r.date)::int end m from public.returns r,p where r.date between p.f and p.t),
co as (select c.*, case when c.date<p.y0 then 0 else extract(month from c.date)::int end m from public.collections c,p where c.date between p.f and p.t),
ex as (select e.*, case when e.date<p.y0 then 0 else extract(month from e.date)::int end m from public.expenses e,p where e.date between p.f and p.t),
vi as (select v.branch_id,v.seller_id,(v.at at time zone 'Asia/Riyadh')::date d from public.visits v), 
vm as (select v.*, case when v.d<p.y0 then 0 else extract(month from v.d)::int end m from vi v,p where v.d between p.f and p.t),
u as (
  select branch_id b,seller_id s,m,sum(amount) gross,sum(amount) filter(where pay='cash') cash,0::numeric ret,0::numeric coll,0::bigint vis,sum(amount) filter(where extract(day from date)<=(select dd from p)) net_d from sa group by 1,2,3
  union all select branch_id,seller_id,m,0,0,sum(amount),0,0,-sum(amount) filter(where extract(day from date)<=(select dd from p)) from re group by 1,2,3
  union all select branch_id,seller_id,m,0,0,0,sum(amount),0,0 from co group by 1,2,3
  union all select branch_id,seller_id,m,0,0,0,0,count(*),0 from vm group by 1,2,3)
select jsonb_build_object('today',private.today(),
 'rows',(select coalesce(jsonb_agg(x),'[]') from (select b,s,m,sum(gross) gross,coalesce(sum(cash),0) cash,sum(ret) ret,sum(coll) coll,sum(vis) vis,coalesce(sum(net_d),0) net_d from u group by 1,2,3) x),
 'expenses',(select coalesce(jsonb_agg(x),'[]') from (select branch_id b,m,category c,sum(amount) v from ex group by 1,2,3) x),
 'reasons',(select coalesce(jsonb_agg(x),'[]') from (select branch_id b,m,reason c,sum(amount) v from re group by 1,2,3) x),
 'targets',(select coalesce(jsonb_agg(x),'[]') from (select branch_id b,extract(month from month)::int m,sales s,collection c,visits v from public.branch_targets,p where month between p.y0 and p.t) x),
 'seller_targets',(select coalesce(jsonb_agg(x),'[]') from (select seller_id s,extract(month from month)::int m,sales,collection,visits from public.seller_targets,p where month between p.y0 and p.t) x),
 'aging',(select coalesce(jsonb_agg(x),'[]') from (select branch_id b,sum(a30) a30,sum(a60) a60,sum(a90) a90,sum(a99) a99 from public.customer_balances group by 1) x),
 'late_tasks',(select count(*) from public.tasks where status='open' and due<private.today())) $$;

create or replace function rep_summary() returns jsonb language sql stable security invoker set search_path='' as $$
with p as (select private.my_seller() me, date_trunc('month',private.today())::date f, (date_trunc('month',private.today())+interval '1 month')::date t)
select jsonb_build_object('today',private.today(),
 'net',(select coalesce(sum(amount),0) from public.sales,p where seller_id=me and date>=f and date<t)-(select coalesce(sum(amount),0) from public.returns,p where seller_id=me and date>=f and date<t),
 'collection',(select coalesce(sum(amount),0) from public.collections,p where seller_id=me and date>=f and date<t),
 'visits',(select count(*) from public.visits,p where seller_id=me and (at at time zone 'Asia/Riyadh')::date>=f and (at at time zone 'Asia/Riyadh')::date<t),
 'target',(select to_jsonb(x) from public.seller_targets x,p where seller_id=me and month=f)) $$;

-- ===== منح التشغيل =====
revoke all on customer_balances from anon, authenticated;
grant select on customer_balances to authenticated, service_role;
grant usage on schema private to authenticated, service_role;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;
revoke execute on function check_overdue(), log_presence(text), log_visit(uuid,uuid,text[],numeric,text,text,date), save_targets(date,jsonb,boolean), transfer_customers(int,int), dashboard(int), rep_summary() from public, anon;
grant execute on function check_overdue(), log_presence(text), log_visit(uuid,uuid,text[],numeric,text,text,date), save_targets(date,jsonb,boolean), transfer_customers(int,int), dashboard(int), rep_summary() to authenticated;
grant usage, select on all sequences in schema public to authenticated, service_role;

do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    alter publication supabase_realtime add table notifications, tasks;
  end if; end $$;
commit;

-- ===== البيانات الأولية: الفروع، ومهام الخطة الـ15، والمستهدفات الـ14 =====
begin;
insert into branches(name,warehouse) values('الرياض','مستودع الرياض'),('جدة','مستودع جدة الرئيسي'),('الشرقية','مستودع الدمام'),('الجنوبية','مستودع الجنوب');
insert into sellers(name,branch_id) select 'معرض جدة',id from branches where name='جدة';
insert into channels(name,source) values('أمازون','مستودع جدة'),('نون','مستودع جدة'),('متجر سلة','فرع الرياض');
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(1,'تثبيت الكادر واستقطاب مندوب لجدة وآخر للرياض','مدير الفرع والإدارات الداعمة','',0) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('إعلان الوظيفتين وتحديد الراتب والحافز','2027-01-15',null,0),('المقابلات واختيار المرشحين','2027-02-10',null,1),('المباشرة وإنشاء حساب كل مندوب في النظام','2027-03-01',null,2),('تقييم أول 30 يومًا','2027-03-31',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(1,'بدء تجربة ممثل الصين ومتابعة الطلبيات العاجلة يوميًا','مدير الفرع والإدارات الداعمة','',1) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('ترشيح ممثل متخصص في إكسسوارات الجوالات','2027-01-31',null,0),('توقيع عقد تجريبي','2027-02-20',null,1),('استلام أول تقرير أسبوعي عن السوق','2027-02-28',null,2),('جدول زمني واضح لكل طلبية قائمة','2027-03-15',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(1,'تجهيز حسابات أمازون ونون ومتجر سلة','مدير الفرع والإدارات الداعمة','',2) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('تسجيل حسابات البائع في أمازون ونون','2027-01-31',null,0),('إنشاء متجر سلة وربط الدفع والشحن','2027-02-28',null,1),('اعتماد الأصناف والأسعار لكل قناة','2027-03-15',null,2),('تصوير المنتجات وكتابة المواصفات','2027-03-31',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(1,'تصنيف العملاء والديون حسب انتظام السداد','مدير الفرع والإدارات الداعمة','',3) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('رفع كشف العملاء والأرصدة إلى النظام','2027-01-15',null,0),('تصنيف كل عميل: ملتزم، متأخر، متعثر','2027-01-31',null,1),('تحديد حد ائتماني للعملاء المؤهلين','2027-02-15',null,2),('خطة تصفية لحسابات المتعثرين','2027-03-15',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(1,'حصر الأصناف الراكدة وتصريفها بأسرع وقت ولو بخسارة','مدير الفرع والإدارات الداعمة','',4) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('جرد المستودعات الأربعة','2027-01-20',null,0),('قائمة الراكد وما انتهت موضته','2027-01-31',null,1),('اعتماد أسعار التصريف','2027-02-10',null,2),('إيقاف إعادة طلب هذه الأصناف','2027-02-10',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(2,'توسيع التغطية في الرياض والشرقية وتنظيم مسارات الزيارات','مدير الفرع ومسؤول الرياض والتسويق','',5) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('حصر محلات الجوالات والأسواق المستهدفة','2027-04-20',null,0),('تقسيم الرياض إلى قطاعات','2027-04-30',null,1),('توزيع العملاء على المناديب دون ازدواجية','2027-05-10',null,2),('خط سير يومي وأسبوعي لكل مندوب','2027-05-20',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(2,'إطلاق أمازون ونون وسلة تدريجيًا حسب الجاهزية','مدير الفرع ومسؤول الرياض والتسويق','',6) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('شحن أول كمية إلى مستودعي أمازون ونون في جدة','2027-04-20',null,0),('إطلاق القناة الأولى','2027-05-01',null,1),('إطلاق متجر سلة من الرياض','2027-06-01',null,2),('تفعيل القناة الثالثة','2027-06-30',null,3)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(2,'استقطاب موظف للتحضير وفق حجم الطلبات المتوقع','مدير الفرع ومسؤول الرياض والتسويق','',7) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('تقدير حجم الطلبات اليومي','2027-04-15',null,0),('الاختيار والتعاقد','2027-05-10',null,1),('التدريب على التغليف وملصقات الشحن','2027-05-25',null,2)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(2,'استقبال الطلبات وفوترتها وإعداد تقرير يومي لكل قناة','بائع فرع الرياض','يوميًا بعد الإطلاق',8) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('نموذج التقرير اليومي لكل قناة','2027-05-01',null,0),('تشغيل المهمة يوميًا بعد الإطلاق',null,'يوميًا',1)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(2,'فحص الطلبات وتغليفها وتسليمها للشحن وفحص المرتجعات','موظف التحضير','عند كل طلب أو مرتجع',9) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('اعتماد معايير الفحص والتغليف','2027-05-25',null,0),('تسجيل حالة كل طلب ومرتجع',null,'عند كل طلب',1)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(3,'تقييم ربحية كل قناة بعد التكلفة والعمولات والمصاريف','مدير الفرع والمحاسبة والمشتريات','',10) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('حصر العمولات والشحن والإعلانات لكل قناة','2027-07-31',null,0),('حساب ربحية الطلب في كل قناة','2027-08-15',null,1),('قرار الاستمرار أو التعديل','2027-08-31',null,2)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(3,'تقييم الحاجة إلى مندوب إضافي بالرياض','مدير الفرع والمحاسبة والمشتريات','',11) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('عدد المحلات غير المغطاة','2027-07-20',null,0),('إنتاجية المندوبين وربحية المنطقة','2027-08-10',null,1),('الاستقطاب إذا ثبتت الجدوى','2027-09-30',null,2)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(3,'تطوير منتجات العلامة الخاصة وتقييم الموردين','مدير الفرع والمحاسبة والمشتريات','',12) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('تقييم الموردين: الجودة والسعر وسرعة التجهيز','2027-07-31',null,0),('اختبار العينات قبل الشراء','2027-08-31',null,1),('طلب كمية تجريبية','2027-09-20',null,2)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(4,'استكمال تغطية الأسواق ومراجعة المستهدفات وتحسين السيولة','الإدارة التنفيذية ومدير الفرع','',13) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('إغلاق المحلات غير المغطاة','2027-10-31',null,0),('مراجعة المستهدفات السنوية','2027-11-15',null,1),('حملة تحصيل نهاية السنة','2027-12-15',null,2)) v(t,d,x,s);
with i as (insert into plan_items(quarter,title,owner,timing,sort) values(4,'تقييم القنوات وقرارات التوسع وإعداد خطة 2028','الإدارة التنفيذية ومدير الفرع','',14) returning id)
insert into plan_steps(item_id,title,due,timing,sort) select i.id,v.t,v.d::date,v.x,v.s from i,(values('تقرير أداء القنوات الثلاث','2027-11-15',null,0),('قرارات التوسع','2027-11-30',null,1),('مسودة خطة 2028','2027-12-20',null,2)) v(t,d,x,s);
insert into goals(title,baseline,target,auto,sort) values('نمو صافي المبيعات السنوية','','15–20%',null,0),
('زيادة العملاء النشطين','','20%',null,1),
('مناديب الرياض','1','3 مبدئيًا','reps_first',2),
('إجمالي مناديب المبيعات','3','6','reps',3),
('إجمالي الموظفين','9','13',null,4),
('قنوات البيع الإلكتروني','0','3',null,5),
('تغطية الأسواق المستهدفة بالرياض','','100%',null,6),
('الاستقرار الوظيفي','','90% فأكثر',null,7),
('توفير المنتجات الجديدة ذات الأولوية','','خلال 15 يومًا',null,8),
('المبيعات النقدية','','80% فأكثر','cash',9),
('الديون المتأخرة فوق 60 يومًا','','خفض 50%','overdue',10),
('المخزون الراكد','','خفض 20%',null,11),
('عيوب المنتجات','','أقل من 2%','defects',12),
('ممثل تجاري داخل الصين','0','1',null,13);
commit;
