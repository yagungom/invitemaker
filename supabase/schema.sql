-- 모바일 초대장 메이커 DB 설정 (v2: 로그인, 요금제, 사용기한, 결제)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하세요. 여러 번 실행해도 됩니다.

create extension if not exists pgcrypto with schema extensions;

-- ─────────────────────────────────────────────
-- 요금제와 상품 (가격과 한도의 기준은 여기 한 곳)
-- ─────────────────────────────────────────────
create table if not exists public.plans (
  code text primary key,            -- free, basic, premium, meetup, memorial
  name text not null,
  max_photos int not null,          -- 손님 화면에 보이는 사진 수
  video boolean not null,           -- 영상 표시
  rsvp boolean not null,            -- 참석 응답 받기
  branding boolean not null,        -- 하단 서비스 로고
  base_days int not null,           -- 유지 일수
  from_event boolean not null       -- true: 행사일 다음 날부터 셈, false: 만든 날(결제일)부터 셈
);
insert into public.plans values
  ('free',     '무료',      0,  false, false, true,  3,   false),
  ('basic',    '베이직',    15, false, true,  false, 30,  true),
  ('premium',  '프리미엄',  40, true,  true,  false, 365, true),
  ('meetup',   '모임',      5,  false, true,  false, 7,   true),
  ('memorial', '부고',      12, true,  false, false, 7,   true)
on conflict (code) do update set name = excluded.name, max_photos = excluded.max_photos, video = excluded.video,
  rsvp = excluded.rsvp, branding = excluded.branding, base_days = excluded.base_days, from_event = excluded.from_event;

create table if not exists public.products (
  code text primary key,            -- basic, premium, meetup, extend
  name text not null,
  price int not null,
  plan text references public.plans(code),  -- 결제 후 바뀔 요금제 (연장 상품은 null)
  extend_days int not null default 0,
  sort int not null default 0
);
insert into public.products values
  ('basic',   '베이직',          9900,  'basic',   0,   1),
  ('premium', '프리미엄',        19900, 'premium', 0,   2),
  ('meetup',  '모임',            2900,  'meetup',  0,   3),
  ('extend',  '기간 연장 180일', 3900,  null,      180, 4)
on conflict (code) do update set name = excluded.name, price = excluded.price, plan = excluded.plan,
  extend_days = excluded.extend_days, sort = excluded.sort;

-- ─────────────────────────────────────────────
-- 초대장, 참석 응답, 주문
-- ─────────────────────────────────────────────
create table if not exists public.invitations (
  id text primary key,
  type text not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- v1에서 넘어오는 경우를 위해 컬럼을 하나씩 추가
alter table public.invitations add column if not exists owner uuid references auth.users(id) on delete cascade;
alter table public.invitations add column if not exists plan text not null default 'free' references public.plans(code);
alter table public.invitations add column if not exists event_date date;
alter table public.invitations add column if not exists extra_days int not null default 0;
alter table public.invitations add column if not exists paid_at timestamptz;
alter table public.invitations add column if not exists expires_at timestamptz not null default now() + interval '3 days';
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'invitations' and column_name = 'edit_token_hash') then
    alter table public.invitations alter column edit_token_hash drop not null;
  end if;
end $$;
create index if not exists invitations_owner_idx on public.invitations(owner, updated_at desc);

create table if not exists public.rsvps (
  id bigint generated always as identity primary key,
  invitation_id text not null references public.invitations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  attending boolean not null,
  party_size int not null default 1 check (party_size between 1 and 20),
  message text check (message is null or char_length(message) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists rsvps_invitation_idx on public.rsvps(invitation_id);

create table if not exists public.orders (
  id text primary key,              -- 토스페이먼츠 orderId
  owner uuid not null references auth.users(id) on delete cascade,
  invitation_id text not null references public.invitations(id) on delete cascade,
  product text not null references public.products(code),
  amount int not null check (amount > 0),
  status text not null default 'ready' check (status in ('ready', 'paid', 'failed')),
  payment_key text,
  approved_at timestamptz,
  raw jsonb,
  created_at timestamptz not null default now()
);
create index if not exists orders_owner_idx on public.orders(owner, created_at desc);

-- 테이블 직접 접근은 막고, 아래 함수로만 읽고 씀
alter table public.plans enable row level security;
alter table public.products enable row level security;
alter table public.invitations enable row level security;
alter table public.rsvps enable row level security;
alter table public.orders enable row level security;

-- v1 함수 정리
drop function if exists public.create_invitation(text, jsonb);
drop function if exists public.update_invitation(text, text, text, jsonb);
drop function if exists public.list_rsvps(text, text);

-- ─────────────────────────────────────────────
-- 계산 도우미
-- ─────────────────────────────────────────────
-- 행사일: 부고는 발인일, 나머지는 일시
create or replace function public.inv_event_date(p_type text, p_content jsonb)
returns date language plpgsql immutable as $$
declare v text := p_content -> 'fields' ->> (case when p_type = 'funeral' then 'out' else 'when' end);
begin
  if v ~ '^\d{4}-\d{2}-\d{2}' then return left(v, 10)::date; end if;
  return null;
exception when others then return null;
end $$;

-- 만료 시각: 행사일 기준 요금제는 행사 다음 날 0시(한국 시각)부터, 아니면 결제일(없으면 생성일)부터 셈
-- 행사일은 기준일에서 2년 넘게 미룰 수 없음
create or replace function public.inv_expiry(p_plan text, p_event date, p_created timestamptz, p_paid timestamptz, p_extra int)
returns timestamptz language sql stable set search_path = public as $$
  select case
           when pl.from_event and p_event is not null
             then ((least(p_event, (coalesce(p_paid, p_created) at time zone 'Asia/Seoul')::date + 730) + 1)::timestamp at time zone 'Asia/Seoul')
           else coalesce(p_paid, p_created)
         end + make_interval(days => pl.base_days + coalesce(p_extra, 0))
    from plans pl where pl.code = p_plan;
$$;

-- 손님 화면에 내보낼 내용: 요금제 한도만큼만 사진·영상을 남김 (원본은 주인이 결제하면 바로 쓰도록 보관)
create or replace function public.inv_public_content(p_plan text, p_content jsonb)
returns jsonb language sql stable set search_path = public as $$
  select jsonb_set(coalesce(p_content, '{}'::jsonb), '{media}', jsonb_build_object(
    'cover', case when pl.max_photos > 0 then coalesce(p_content -> 'media' -> 'cover', '"art"'::jsonb) else '"art"'::jsonb end,
    'photos', (select coalesce(jsonb_agg(e order by i), '[]'::jsonb)
                 from jsonb_array_elements(case when jsonb_typeof(p_content -> 'media' -> 'photos') = 'array'
                                                then p_content -> 'media' -> 'photos' else '[]'::jsonb end) with ordinality t(e, i)
                where i <= pl.max_photos),
    'video', case when pl.video then coalesce(p_content -> 'media' -> 'video', 'null'::jsonb) else 'null'::jsonb end))
    from plans pl where pl.code = p_plan;
$$;

create or replace function public.inv_owner_json(r public.invitations)
returns json language sql stable set search_path = public as $$
  select json_build_object('id', r.id, 'type', r.type, 'plan', r.plan, 'plan_name', pl.name,
    'expires_at', r.expires_at, 'expired', r.expires_at < now(), 'event_date', r.event_date,
    'paid_at', r.paid_at, 'updated_at', r.updated_at, 'content', r.content)
    from plans pl where pl.code = r.plan;
$$;

-- ─────────────────────────────────────────────
-- 누구나 쓰는 함수
-- ─────────────────────────────────────────────
create or replace function public.list_products()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('code', code, 'name', name, 'price', price, 'plan', plan, 'extend_days', extend_days) order by sort), '[]'::json)
    from products;
$$;

create or replace function public.list_plans()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(row_to_json(p) order by p.base_days), '[]'::json) from plans p;
$$;

-- 손님용 조회: 기간이 끝났으면 내용 없이 만료 표시만
create or replace function public.get_invitation(p_id text)
returns json language sql stable security definer set search_path = public as $$
  select case when i.expires_at < now()
    then json_build_object('id', i.id, 'type', i.type, 'expired', true, 'expires_at', i.expires_at)
    else json_build_object('id', i.id, 'type', i.type, 'expired', false, 'expires_at', i.expires_at,
           'rsvp', pl.rsvp, 'branding', pl.branding, 'content', inv_public_content(i.plan, i.content))
    end
    from invitations i join plans pl on pl.code = i.plan
   where i.id = p_id;
$$;

create or replace function public.add_rsvp(p_id text, p_name text, p_attending boolean, p_party int, p_message text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from invitations i join plans pl on pl.code = i.plan
                  where i.id = p_id and pl.rsvp and i.expires_at > now()) then
    return false;
  end if;
  if coalesce(trim(p_name), '') = '' then raise exception '이름을 적어 주세요'; end if;
  insert into rsvps(invitation_id, name, attending, party_size, message)
  values (p_id, left(trim(p_name), 40), p_attending, greatest(1, least(coalesce(p_party, 1), 20)), nullif(left(trim(p_message), 300), ''));
  return true;
end $$;

-- ─────────────────────────────────────────────
-- 로그인한 주인만 쓰는 함수
-- ─────────────────────────────────────────────
create or replace function public.save_invitation(p_id text, p_type text, p_content jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  r invitations;
begin
  if uid is null then raise exception '로그인이 필요해요'; end if;
  if octet_length(p_content::text) > 100000 then raise exception '내용이 너무 깁니다'; end if;
  if p_id is null then
    if p_type not in ('wedding', 'dol', 'seventy', 'funeral', 'meetup') then raise exception '알 수 없는 초대장 종류'; end if;
    if (select count(*) from invitations where owner = uid and created_at > now() - interval '1 day') >= 30 then
      raise exception '하루에 만들 수 있는 초대장 수를 넘었어요';
    end if;
    insert into invitations(id, owner, type, content, plan, event_date)
    values (encode(gen_random_bytes(5), 'hex'), uid, p_type, p_content,
            case when p_type = 'funeral' then 'memorial' else 'free' end, inv_event_date(p_type, p_content))
    returning * into r;
  else
    update invitations set content = p_content, event_date = inv_event_date(type, p_content), updated_at = now()
     where id = p_id and owner = uid
    returning * into r;
    if not found then raise exception '내 초대장이 아니거나 없는 초대장이에요'; end if;
  end if;
  -- 고쳐 저장해도 기간이 줄지는 않음 (연장으로 살린 기간 보호)
  update invitations set expires_at = greatest(
           case when p_id is null then '-infinity'::timestamptz else expires_at end,
           inv_expiry(r.plan, r.event_date, r.created_at, r.paid_at, r.extra_days))
   where id = r.id returning * into r;
  return inv_owner_json(r);
end $$;

create or replace function public.my_invitations()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(inv_owner_json(i) order by i.updated_at desc), '[]'::json)
    from invitations i where i.owner = auth.uid();
$$;

create or replace function public.list_rsvps(p_id text)
returns table(name text, attending boolean, party_size int, message text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.name, r.attending, r.party_size, r.message, r.created_at
    from rsvps r join invitations i on i.id = r.invitation_id
   where i.id = p_id and i.owner = auth.uid()
   order by r.created_at desc;
$$;

-- 주문 만들기: 금액은 여기서만 정함 (화면에서 보낸 금액은 믿지 않음)
create or replace function public.create_order(p_invitation_id text, p_product text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  inv invitations;
  prod products;
  cur_price int;
  v_amount int;
  v_id text := 'inv_' || encode(gen_random_bytes(12), 'hex');
  label text;
begin
  if uid is null then raise exception '로그인이 필요해요'; end if;
  select * into inv from invitations where id = p_invitation_id and owner = uid;
  if not found then raise exception '내 초대장이 아니거나 없는 초대장이에요'; end if;
  select * into prod from products where code = p_product;
  if not found then raise exception '없는 상품이에요'; end if;

  if prod.code = 'extend' then
    if inv.plan = 'free' then raise exception '무료 초대장은 먼저 요금제를 골라 주세요'; end if;
  elsif inv.type = 'funeral' then
    raise exception '부고는 무료예요. 기간 연장만 살 수 있어요';
  elsif inv.type = 'meetup' and prod.code not in ('meetup', 'premium') then
    raise exception '모임 안내에는 모임 또는 프리미엄 요금제를 쓸 수 있어요';
  elsif inv.type <> 'meetup' and prod.code = 'meetup' then
    raise exception '모임 요금제는 모임 안내에만 쓸 수 있어요';
  elsif inv.plan = prod.plan or inv.plan = 'premium' then
    raise exception '이미 같은 요금제이거나 더 높은 요금제예요';
  end if;

  -- 업그레이드는 이미 낸 요금제 가격만큼 빼 줌
  select price into cur_price from products where plan = inv.plan;
  v_amount := prod.price - case when prod.plan is not null then coalesce(cur_price, 0) else 0 end;
  if v_amount <= 0 then raise exception '결제할 금액이 없어요'; end if;

  label := (case inv.type when 'wedding' then '청첩장' when 'dol' then '돌잔치 초대장' when 'seventy' then '칠순 초대장'
                          when 'funeral' then '부고' else '모임 안내' end) || ' ' || prod.name
           || case when prod.plan is not null and cur_price is not null then ' 업그레이드' else '' end;
  insert into orders(id, owner, invitation_id, product, amount) values (v_id, uid, inv.id, prod.code, v_amount);
  return json_build_object('order_id', v_id, 'amount', v_amount, 'order_name', label, 'customer_key', uid);
end $$;

create or replace function public.my_orders()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', o.id, 'invitation_id', o.invitation_id, 'product', o.product,
           'amount', o.amount, 'status', o.status, 'approved_at', o.approved_at, 'created_at', o.created_at)
         order by o.created_at desc), '[]'::json)
    from orders o where o.owner = auth.uid();
$$;

-- ─────────────────────────────────────────────
-- 결제 승인 서버(api/confirm.js)만 쓰는 함수: service_role 전용
-- ─────────────────────────────────────────────
create or replace function public.get_order_for_confirm(p_order_id text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', id, 'amount', amount, 'status', status, 'invitation_id', invitation_id)
    from orders where id = p_order_id;
$$;

create or replace function public.mark_order_paid(p_order_id text, p_payment_key text, p_amount int, p_raw jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare
  o orders;
  prod products;
  r invitations;
begin
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception '없는 주문이에요'; end if;
  if o.status = 'paid' then
    select * into r from invitations where id = o.invitation_id;
    return json_build_object('already', true, 'invitation_id', r.id, 'plan', r.plan, 'expires_at', r.expires_at);
  end if;
  if o.amount <> p_amount then raise exception '주문 금액이 맞지 않아요'; end if;
  select * into prod from products where code = o.product;

  update orders set status = 'paid', payment_key = p_payment_key, approved_at = now(), raw = p_raw where id = o.id;
  update invitations set
      plan = coalesce(prod.plan, plan),
      paid_at = case when prod.plan is not null then coalesce(paid_at, now()) else paid_at end,
      extra_days = extra_days + prod.extend_days
   where id = o.invitation_id
  returning * into r;
  update invitations set expires_at = greatest(
           inv_expiry(r.plan, r.event_date, r.created_at, r.paid_at, r.extra_days),
           -- 연장은 이미 지난 초대장도 오늘부터 살려 줌
           case when prod.extend_days > 0 then now() + make_interval(days => prod.extend_days) else '-infinity'::timestamptz end)
   where id = r.id
  returning * into r;
  return json_build_object('already', false, 'invitation_id', r.id, 'plan', r.plan, 'expires_at', r.expires_at);
end $$;

create or replace function public.mark_order_failed(p_order_id text, p_raw jsonb)
returns void language sql security definer set search_path = public as $$
  update orders set status = 'failed', raw = p_raw where id = p_order_id and status = 'ready';
$$;

-- ─────────────────────────────────────────────
-- 실행 권한
-- ─────────────────────────────────────────────
revoke all on function public.inv_expiry(text, date, timestamptz, timestamptz, int) from public;
revoke all on function public.inv_public_content(text, jsonb) from public;
revoke all on function public.inv_owner_json(public.invitations) from public;
revoke all on function public.get_order_for_confirm(text) from public, anon, authenticated;
revoke all on function public.mark_order_paid(text, text, int, jsonb) from public, anon, authenticated;
revoke all on function public.mark_order_failed(text, jsonb) from public, anon, authenticated;
grant execute on function public.get_order_for_confirm(text) to service_role;
grant execute on function public.mark_order_paid(text, text, int, jsonb) to service_role;
grant execute on function public.mark_order_failed(text, jsonb) to service_role;

grant execute on function public.list_products() to anon, authenticated;
grant execute on function public.list_plans() to anon, authenticated;
grant execute on function public.get_invitation(text) to anon, authenticated;
grant execute on function public.add_rsvp(text, text, boolean, int, text) to anon, authenticated;
revoke all on function public.save_invitation(text, text, jsonb) from public, anon;
revoke all on function public.my_invitations() from public, anon;
revoke all on function public.list_rsvps(text) from public, anon;
revoke all on function public.create_order(text, text) from public, anon;
revoke all on function public.my_orders() from public, anon;
grant execute on function public.save_invitation(text, text, jsonb) to authenticated;
grant execute on function public.my_invitations() to authenticated;
grant execute on function public.list_rsvps(text) to authenticated;
grant execute on function public.create_order(text, text) to authenticated;
grant execute on function public.my_orders() to authenticated;

-- ─────────────────────────────────────────────
-- 사진·영상 저장소: 누구나 보기, 업로드는 로그인한 사람이 자기 폴더에만
-- ─────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invite-media', 'invite-media', true, 52428800,
        array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "invite media upload" on storage.objects;
create policy "invite media upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invite-media' and (storage.foldername(name))[1] = auth.uid()::text);
