-- RLS and integrity tests for workspaces. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Two users: the owner and someone who should see nothing.
insert into auth.users (id, email, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'rls-owner@example.test', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'rls-other@example.test', 'authenticated', 'authenticated');

-- Helper: act as a given user for the following statements.
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end;
$$;

create function pg_temp.act_as_anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
end;
$$;

select has_table('public', 'workspaces', 'workspaces exists');
select is(
  (select relrowsecurity from pg_class where oid = 'public.workspaces'::regclass),
  true,
  'RLS is enabled on workspaces'
);

-- ── Owner creates and reads their workspace ────────────────────────────────
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');

select lives_ok(
  $$ insert into public.workspaces (owner_id) values ('11111111-1111-1111-1111-111111111111') $$,
  'owner can create their own workspace'
);
select is((select count(*)::int from public.workspaces), 1, 'owner sees exactly their workspace');

select throws_ok(
  $$ insert into public.workspaces (owner_id) values ('22222222-2222-2222-2222-222222222222') $$,
  '42501',
  null,
  'owner cannot create a workspace for someone else'
);

select throws_ok(
  $$ insert into public.workspaces (owner_id) values ('11111111-1111-1111-1111-111111111111') $$,
  '42501',
  null,
  'one workspace per owner (anyone already in a workspace cannot create another)'
);

select throws_ok(
  $$ update public.workspaces set timezone = 'Mars/Olympus_Mons' $$,
  '22023',
  null,
  'unknown time zones are rejected'
);

select lives_ok(
  $$ update public.workspaces set timezone = 'Europe/London' $$,
  'owner can change their time zone'
);

select throws_ok(
  $$ update public.workspaces set owner_id = '22222222-2222-2222-2222-222222222222' $$,
  '42501',
  null,
  'ownership cannot be transferred'
);

select is(
  public.is_workspace_owner((select id from public.workspaces limit 1)),
  true,
  'is_workspace_owner is true for the owner'
);

-- ── Another signed-in user sees and changes nothing ────────────────────────
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');

select is((select count(*)::int from public.workspaces), 0, 'other user cannot read the owner''s workspace');

update public.workspaces set name = 'Hijacked';
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select is((select name from public.workspaces limit 1), 'So Much! Studios', 'other user cannot rename it');

-- ── Anonymous visitors have no access at all ───────────────────────────────
select pg_temp.act_as_anon();
select throws_ok(
  $$ select count(*) from public.workspaces $$,
  '42501',
  null,
  'anon has no table privileges'
);

-- ── Deletion is not available through the API ──────────────────────────────
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$ delete from public.workspaces $$,
  '42501',
  null,
  'workspaces cannot be deleted through the API'
);

select * from finish();
rollback;
