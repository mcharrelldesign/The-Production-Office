-- The Advance: projects, ideas and tags. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(20);

-- Two offices: A (owner + editor) and B (another owner).
insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('a1111111-0000-0000-0000-000000000001', 'adv-owner@example.test', 'authenticated', 'authenticated', now()),
  ('a1111111-0000-0000-0000-000000000002', 'adv-editor@example.test', 'authenticated', 'authenticated', now()),
  ('b2222222-0000-0000-0000-000000000001', 'adv-other@example.test', 'authenticated', 'authenticated', now());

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

select pg_temp.act_as('a1111111-0000-0000-0000-000000000001');
insert into public.workspaces (id, owner_id) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a1111111-0000-0000-0000-000000000001');
select pg_temp.act_as('b2222222-0000-0000-0000-000000000001');
insert into public.workspaces (id, owner_id) values ('bbbbbbbb-0000-0000-0000-00000000000b', 'b2222222-0000-0000-0000-000000000001');

select pg_temp.as_postgres();
insert into public.workspace_members (workspace_id, user_id, role, email)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a1111111-0000-0000-0000-000000000002', 'editor', 'adv-editor@example.test');

-- B has a project and an idea of its own.
insert into public.projects (id, workspace_id, title)
values ('bbbbbbbb-0000-0000-0000-0000000000f1', 'bbbbbbbb-0000-0000-0000-00000000000b', 'B project');
insert into public.ideas (id, workspace_id, raw_text)
values ('bbbbbbbb-0000-0000-0000-0000000000e1', 'bbbbbbbb-0000-0000-0000-00000000000b', 'B secret idea');

-- ── Capture ─────────────────────────────────────────────────────────────────
select pg_temp.act_as('a1111111-0000-0000-0000-000000000002');
select lives_ok(
  $$ insert into public.ideas (id, workspace_id, raw_text, source_url)
     values ('aaaaaaaa-0000-0000-0000-0000000000e1', 'aaaaaaaa-0000-0000-0000-00000000000a',
             'Why am I rewriting the advance into a group text?', 'https://example.test/a') $$,
  'an editor can capture an idea'
);
select is(
  (select created_by from public.ideas where id = 'aaaaaaaa-0000-0000-0000-0000000000e1'),
  'a1111111-0000-0000-0000-000000000002'::uuid,
  'created_by is the signed-in member'
);
select is(
  (select state from public.ideas where id = 'aaaaaaaa-0000-0000-0000-0000000000e1'),
  'inbox',
  'new captures land in the inbox'
);
select throws_ok(
  $$ insert into public.ideas (workspace_id, raw_text, created_by)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'x', 'a1111111-0000-0000-0000-000000000001') $$,
  '42501', null,
  'created_by cannot be forged'
);
select throws_ok(
  $$ insert into public.ideas (workspace_id, raw_text) values ('aaaaaaaa-0000-0000-0000-00000000000a', '   ') $$,
  '23514', null,
  'blank captures are refused'
);
select throws_ok(
  $$ insert into public.ideas (workspace_id, raw_text, source_url)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'x', 'javascript:alert(1)') $$,
  '23514', null,
  'only http(s) links are stored'
);
select is(
  (select count(*)::int from public.ideas where search @@ websearch_to_tsquery('english', 'group text')),
  1,
  'captures are searchable'
);

-- ── Workspace isolation ─────────────────────────────────────────────────────
select is(
  (select count(*)::int from public.ideas),
  1,
  'members see only their own office''s ideas'
);
select is((select count(*)::int from public.projects), 0, 'and only their own projects');
select throws_ok(
  $$ insert into public.ideas (workspace_id, raw_text) values ('bbbbbbbb-0000-0000-0000-00000000000b', 'sneaky') $$,
  '42501', null,
  'nobody can capture into another office'
);
select throws_ok(
  $$ update public.ideas set workspace_id = 'bbbbbbbb-0000-0000-0000-00000000000b'
     where id = 'aaaaaaaa-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'an idea cannot move to another office'
);
select throws_ok(
  $$ update public.ideas set project_id = 'bbbbbbbb-0000-0000-0000-0000000000f1'
     where id = 'aaaaaaaa-0000-0000-0000-0000000000e1' $$,
  '23503', null,
  'an idea cannot link to another office''s project'
);

-- ── Projects ────────────────────────────────────────────────────────────────
select lives_ok(
  $$ insert into public.projects (id, workspace_id, title, stage, disclosure)
     values ('aaaaaaaa-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-00000000000a',
             'Morning brief tool', 'exploring', 'abstract_only') $$,
  'a member can start a project'
);
select is(
  (select disclosure from public.projects where id = 'aaaaaaaa-0000-0000-0000-0000000000f1'),
  'abstract_only',
  'disclosure is stored as chosen'
);
select throws_ok(
  $$ insert into public.projects (workspace_id, title) values ('aaaaaaaa-0000-0000-0000-00000000000a', ' morning BRIEF tool ') $$,
  '23505', null,
  'project titles are unique per office, ignoring case and spacing'
);
select lives_ok(
  $$ update public.ideas set project_id = 'aaaaaaaa-0000-0000-0000-0000000000f1', state = 'marinating'
     where id = 'aaaaaaaa-0000-0000-0000-0000000000e1' $$,
  'an idea can join a project and marinate'
);
select throws_ok(
  $$ delete from public.projects where id = 'aaaaaaaa-0000-0000-0000-0000000000f1' $$,
  '42501', null,
  'projects are not deleted in Milestone One'
);

-- ── Tags ────────────────────────────────────────────────────────────────────
insert into public.tags (id, workspace_id, name)
values ('aaaaaaaa-0000-0000-0000-0000000000c1', 'aaaaaaaa-0000-0000-0000-00000000000a', 'touring');
insert into public.idea_tags (workspace_id, idea_id, tag_id)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-0000000000e1', 'aaaaaaaa-0000-0000-0000-0000000000c1');
select throws_ok(
  $$ insert into public.tags (workspace_id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Touring') $$,
  '23514', null,
  'tag names are stored lowercase'
);

-- ── Delete ──────────────────────────────────────────────────────────────────
select lives_ok(
  $$ delete from public.ideas where id = 'aaaaaaaa-0000-0000-0000-0000000000e1' $$,
  'a member can delete an idea'
);
select pg_temp.as_postgres();
select is(
  (select count(*)::int from public.idea_tags where idea_id = 'aaaaaaaa-0000-0000-0000-0000000000e1'),
  0,
  'deleting an idea removes its tags'
);

select * from finish();
rollback;
