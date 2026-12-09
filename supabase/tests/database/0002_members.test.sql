-- Membership, invitations and the sign-up guard. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(24);

-- Owner, an invited editor, and an outsider.
insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('a1111111-1111-1111-1111-111111111111', 'crew-owner@example.test', 'authenticated', 'authenticated', now()),
  ('b2222222-2222-2222-2222-222222222222', 'crew-editor@example.test', 'authenticated', 'authenticated', now()),
  ('c3333333-3333-3333-3333-333333333333', 'crew-outsider@example.test', 'authenticated', 'authenticated', now());

create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end;
$$;

create function pg_temp.as_postgres() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

-- ── Owner creates the office and becomes its owner member ──────────────────
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
insert into public.workspaces (id, owner_id)
values ('d4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111');

select is(
  (select role from public.workspace_members where user_id = 'a1111111-1111-1111-1111-111111111111'),
  'owner',
  'creating a workspace makes the creator its owner member'
);

-- ── The sign-up guard ───────────────────────────────────────────────────────
select pg_temp.as_postgres();
select is(
  public.hook_before_user_created('{"user": {"email": "crew-editor@example.test"}}'::jsonb) -> 'error' ->> 'http_code',
  '403',
  'uninvited addresses are refused'
);

select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select lives_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, invited_by)
     values ('d4444444-4444-4444-4444-444444444444', 'crew-editor@example.test', 'a1111111-1111-1111-1111-111111111111') $$,
  'owner can invite'
);

select pg_temp.as_postgres();
select is(
  public.hook_before_user_created('{"user": {"email": "  Crew-Editor@Example.TEST "}}'::jsonb),
  '{}'::jsonb,
  'an invited address is allowed, regardless of case and spacing'
);

select is(
  has_function_privilege('authenticated', 'public.hook_before_user_created(jsonb)', 'execute'),
  false,
  'signed-in users cannot call the guard'
);

-- ── Invitations are the owner's business ───────────────────────────────────
select pg_temp.act_as('c3333333-3333-3333-3333-333333333333');
select is((select count(*)::int from public.workspace_invitations), 0, 'outsiders cannot see invitations');
select throws_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, invited_by)
     values ('d4444444-4444-4444-4444-444444444444', 'friend@example.test', 'c3333333-3333-3333-3333-333333333333') $$,
  '42501',
  null,
  'outsiders cannot invite people'
);

select is(public.accept_invitations(), 0, 'an outsider has nothing to accept');
select is((select count(*)::int from public.workspaces), 0, 'outsiders cannot see the workspace');
select is((select count(*)::int from public.workspace_members), 0, 'outsiders cannot see the crew');

-- ── The invited editor joins ────────────────────────────────────────────────
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select is(public.accept_invitations(), 1, 'the invited editor joins on sign-in');
select is(public.accept_invitations(), 0, 'accepting twice does nothing more');
select is((select count(*)::int from public.workspaces), 1, 'the editor can see the workspace');
select is((select count(*)::int from public.workspace_members), 2, 'the editor can see the crew');
select is(public.is_workspace_member('d4444444-4444-4444-4444-444444444444'), true, 'is_workspace_member is true for the editor');
select is(public.is_workspace_owner('d4444444-4444-4444-4444-444444444444'), false, 'the editor is not the owner');

select throws_ok(
  $$ insert into public.workspaces (owner_id) values ('b2222222-2222-2222-2222-222222222222') $$,
  '42501',
  null,
  'editors cannot create workspaces of their own'
);

update public.workspaces set name = 'Renamed by editor';
delete from public.workspace_members where user_id = 'a1111111-1111-1111-1111-111111111111';
select throws_ok(
  $$ insert into public.workspace_invitations (workspace_id, email, invited_by)
     values ('d4444444-4444-4444-4444-444444444444', 'friend@example.test', 'b2222222-2222-2222-2222-222222222222') $$,
  '42501',
  null,
  'editors cannot invite people'
);

select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
select is((select name from public.workspaces), 'So Much! Studios', 'editors cannot change workspace settings');
select is((select count(*)::int from public.workspace_members), 2, 'editors cannot remove anyone');

-- ── Removal ─────────────────────────────────────────────────────────────────
delete from public.workspace_members where user_id = 'a1111111-1111-1111-1111-111111111111';
select is((select count(*)::int from public.workspace_members where role = 'owner'), 1, 'the owner cannot remove themselves');

delete from public.workspace_members where user_id = 'b2222222-2222-2222-2222-222222222222';
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select is((select count(*)::int from public.workspaces), 0, 'a removed editor loses access immediately');
select is(public.accept_invitations(), 0, 'a removed editor cannot rejoin with the old invitation');

-- Re-invited: the owner renews the invitation, and they can join again.
select pg_temp.act_as('a1111111-1111-1111-1111-111111111111');
update public.workspace_invitations set accepted_at = null, accepted_by = null
where email = 'crew-editor@example.test';
select pg_temp.act_as('b2222222-2222-2222-2222-222222222222');
select is(public.accept_invitations(), 1, 'a re-invited editor can rejoin');

select * from finish();
rollback;
