-- 모바일 초대장 메이커 DB 설정
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하세요. 여러 번 실행해도 됩니다.

create extension if not exists pgcrypto with schema extensions;

-- 초대장: id가 손님용 링크, 수정은 관리 토큰(해시로만 저장)으로만 가능
create table if not exists public.invitations (
  id text primary key,
  edit_token_hash text not null,
  type text not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 참석 응답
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

-- 테이블 직접 접근은 막고, 아래 함수로만 읽고 씀
alter table public.invitations enable row level security;
alter table public.rsvps enable row level security;

create or replace function public.create_invitation(p_type text, p_content jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id text := encode(gen_random_bytes(5), 'hex');
  v_token text := encode(gen_random_bytes(24), 'hex');
begin
  if p_type not in ('wedding','dol','seventy','funeral','meetup') then raise exception '알 수 없는 초대장 종류'; end if;
  if octet_length(p_content::text) > 100000 then raise exception '내용이 너무 깁니다'; end if;
  insert into invitations(id, edit_token_hash, type, content)
  values (v_id, encode(digest(v_token, 'sha256'), 'hex'), p_type, p_content);
  return json_build_object('id', v_id, 'token', v_token);
end $$;

create or replace function public.update_invitation(p_id text, p_token text, p_type text, p_content jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_type not in ('wedding','dol','seventy','funeral','meetup') then raise exception '알 수 없는 초대장 종류'; end if;
  if octet_length(p_content::text) > 100000 then raise exception '내용이 너무 깁니다'; end if;
  update invitations set type = p_type, content = p_content, updated_at = now()
   where id = p_id and edit_token_hash = encode(digest(p_token, 'sha256'), 'hex');
  return found;
end $$;

create or replace function public.get_invitation(p_id text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', id, 'type', type, 'content', content) from invitations where id = p_id;
$$;

create or replace function public.add_rsvp(p_id text, p_name text, p_attending boolean, p_party int, p_message text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from invitations where id = p_id) then return false; end if;
  insert into rsvps(invitation_id, name, attending, party_size, message)
  values (p_id, left(trim(p_name), 40), p_attending, greatest(1, least(coalesce(p_party, 1), 20)), nullif(left(trim(p_message), 300), ''));
  return true;
end $$;

create or replace function public.list_rsvps(p_id text, p_token text)
returns table(name text, attending boolean, party_size int, message text, created_at timestamptz)
language sql stable security definer set search_path = public, extensions as $$
  select r.name, r.attending, r.party_size, r.message, r.created_at
    from rsvps r join invitations i on i.id = r.invitation_id
   where i.id = p_id and i.edit_token_hash = encode(digest(p_token, 'sha256'), 'hex')
   order by r.created_at desc;
$$;

grant execute on function public.create_invitation(text, jsonb) to anon, authenticated;
grant execute on function public.update_invitation(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_invitation(text) to anon, authenticated;
grant execute on function public.add_rsvp(text, text, boolean, int, text) to anon, authenticated;
grant execute on function public.list_rsvps(text, text) to anon, authenticated;

-- 사진·영상 저장소: 누구나 보기, 업로드는 허용 형식과 50MB 이하만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invite-media', 'invite-media', true, 52428800,
        array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "invite media upload" on storage.objects;
create policy "invite media upload" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'invite-media');
