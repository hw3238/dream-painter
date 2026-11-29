-- 꿈해몽 AI (Dream Painter) — dream_profiles RLS 최종 정책
-- Supabase SQL Editor 에서 1회 실행하세요. (project: tqizfektekneuuoyxobp)
-- 목적:
--   1) have323807@gmail.com 가입 시 role=admin, plan=pro 로 insert 허용
--   2) 일반 가입자는 role=user, plan=free 만 insert 허용
--   3) 관리자(role=admin)는 전체 회원 조회 + 등급(Free↔Pro) PATCH 허용
--   4) 일반 회원은 자기 행의 카운터(dream_count, last_dream_at, last_seen_at)만 갱신
--   5) 일반 회원이 스스로 role/plan 을 올리는 권한 상승 차단 (트리거)
--   6) 테스트 계정 정리 (qa.dream*@example.com)

do $$
declare p record;
begin
  for p in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'dream_profiles' loop
    execute format('drop policy %I on public.dream_profiles', p.policyname);
  end loop;
end $$;

alter table public.dream_profiles enable row level security;

create or replace function public.is_dream_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.dream_profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

grant execute on function public.is_dream_admin() to authenticated;

-- 조회: 본인 행 또는 관리자 전체
create policy "dream_profiles_select" on public.dream_profiles
  for select to authenticated
  using (id = auth.uid() or public.is_dream_admin());

-- 생성: 본인 행만. 관리자 이메일은 admin/pro, 그 외는 user/free
create policy "dream_profiles_insert" on public.dream_profiles
  for insert to authenticated
  with check (
    id = auth.uid() and (
      (email = 'have323807@gmail.com' and role = 'admin' and plan = 'pro')
      or (email <> 'have323807@gmail.com' and role = 'user' and plan = 'free')
    )
  );

-- 갱신: 본인 행 / 관리자는 전체
create policy "dream_profiles_update_self" on public.dream_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "dream_profiles_update_admin" on public.dream_profiles
  for update to authenticated
  using (public.is_dream_admin())
  with check (public.is_dream_admin());

-- 일반 회원의 role/plan 변경 차단 (관리자만 변경 가능)
create or replace function public.dream_profiles_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_dream_admin() then
    new.role := old.role;
    new.plan := old.plan;
  end if;
  return new;
end $$;

drop trigger if exists dream_profiles_guard on public.dream_profiles;
create trigger dream_profiles_guard
  before update on public.dream_profiles
  for each row execute function public.dream_profiles_guard();

grant select, insert, update on public.dream_profiles to authenticated;

-- 테스트 계정 흔적 제거 (프로필은 FK on delete cascade 로 함께 삭제)
delete from auth.users where email like 'qa.dream%@example.com';
