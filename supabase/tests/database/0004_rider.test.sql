-- The Rider: versioned brand knowledge. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(15);

insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('d1111111-0000-0000-0000-000000000001', 'rider-owner@example.test', 'authenticated', 'authenticated', now()),
  ('d1111111-0000-0000-0000-000000000002', 'rider-editor@example.test', 'authenticated', 'authenticated', now()),
  ('e2222222-0000-0000-0000-000000000001', 'rider-other@example.test', 'authenticated', 'authenticated', now());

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

select pg_temp.act_as('d1111111-0000-0000-0000-000000000001');
insert into public.workspaces (id, owner_id) values ('dddddddd-0000-0000-0000-00000000000d', 'd1111111-0000-0000-0000-000000000001');
select pg_temp.act_as('e2222222-0000-0000-0000-000000000001');
insert into public.workspaces (id, owner_id) values ('eeeeeeee-0000-0000-0000-00000000000e', 'e2222222-0000-0000-0000-000000000001');
insert into public.rider_entries (id, workspace_id, title) values ('eeeeeeee-0000-0000-0000-0000000000a1', 'eeeeeeee-0000-0000-0000-00000000000e', 'Other voice');

select pg_temp.as_postgres();
insert into public.workspace_members (workspace_id, user_id, role, email)
values ('dddddddd-0000-0000-0000-00000000000d', 'd1111111-0000-0000-0000-000000000002', 'editor', 'rider-editor@example.test');

-- ── Owner writes ────────────────────────────────────────────────────────────
select pg_temp.act_as('d1111111-0000-0000-0000-000000000001');
select lives_ok(
  $$ insert into public.rider_entries (id, workspace_id, title, kind)
     values ('dddddddd-0000-0000-0000-0000000000a1', 'dddddddd-0000-0000-0000-00000000000d', 'Voice', 'voice') $$,
  'the owner can add an entry'
);
select lives_ok(
  $$ insert into public.rider_entry_versions (workspace_id, entry_id, body)
     values ('dddddddd-0000-0000-0000-00000000000d', 'dddddddd-0000-0000-0000-0000000000a1', 'Dry, specific, restrained.') $$,
  'the owner can save a version'
);
insert into public.rider_entry_versions (workspace_id, entry_id, body, status)
values ('dddddddd-0000-0000-0000-00000000000d', 'dddddddd-0000-0000-0000-0000000000a1', 'Dry, specific, restrained.', 'approved');

select results_eq(
  $$ select version_number, status from public.rider_entry_versions
     where entry_id = 'dddddddd-0000-0000-0000-0000000000a1' order by version_number $$,
  $$ values (1, 'provisional'), (2, 'approved') $$,
  'versions are numbered in order and default to provisional'
);
select throws_ok(
  $$ update public.rider_entry_versions set body = 'rewritten' where entry_id = 'dddddddd-0000-0000-0000-0000000000a1' $$,
  '42501', null,
  'versions cannot be edited'
);
select throws_ok(
  $$ delete from public.rider_entry_versions where entry_id = 'dddddddd-0000-0000-0000-0000000000a1' $$,
  '42501', null,
  'versions cannot be deleted'
);
select throws_ok(
  $$ insert into public.rider_entry_versions (workspace_id, entry_id, body, version_number)
     values ('dddddddd-0000-0000-0000-00000000000d', 'dddddddd-0000-0000-0000-0000000000a1', 'x', 1) $$,
  '42501', null,
  'version numbers cannot be chosen by the client'
);
select throws_ok(
  $$ insert into public.rider_entry_versions (workspace_id, entry_id, body)
     values ('dddddddd-0000-0000-0000-00000000000d', 'dddddddd-0000-0000-0000-0000000000a1', '  ') $$,
  '23514', null,
  'empty versions are refused'
);
select throws_ok(
  $$ delete from public.rider_entries where id = 'dddddddd-0000-0000-0000-0000000000a1' $$,
  '42501', null,
  'entries are archived, not deleted'
);
select lives_ok(
  $$ update public.rider_entries set archived_at = now() where id = 'dddddddd-0000-0000-0000-0000000000a1' $$,
  'the owner can archive an entry'
);

-- ── Editors read, but can't change ──────────────────────────────────────────
select pg_temp.act_as('d1111111-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from public.rider_entry_versions),
  2,
  'an editor can read the office''s Rider'
);
select throws_ok(
  $$ insert into public.rider_entry_versions (workspace_id, entry_id, body)
     values ('dddddddd-0000-0000-0000-00000000000d', 'dddddddd-0000-0000-0000-0000000000a1', 'editor rewrite') $$,
  '42501', null,
  'an editor cannot save a version'
);
select throws_ok(
  $$ insert into public.rider_entries (workspace_id, title) values ('dddddddd-0000-0000-0000-00000000000d', 'Editor entry') $$,
  '42501', null,
  'an editor cannot add an entry'
);
update public.rider_entries set title = 'Hijacked' where id = 'dddddddd-0000-0000-0000-0000000000a1';
select pg_temp.as_postgres();
select is(
  (select title from public.rider_entries where id = 'dddddddd-0000-0000-0000-0000000000a1'),
  'Voice',
  'an editor''s update changes nothing'
);

-- ── Other offices ───────────────────────────────────────────────────────────
select pg_temp.act_as('d1111111-0000-0000-0000-000000000001');
select is(
  (select count(*)::int from public.rider_entries where workspace_id = 'eeeeeeee-0000-0000-0000-00000000000e'),
  0,
  'another office''s Rider is invisible'
);
select throws_ok(
  $$ insert into public.rider_entry_versions (workspace_id, entry_id, body)
     values ('dddddddd-0000-0000-0000-00000000000d', 'eeeeeeee-0000-0000-0000-0000000000a1', 'cross-office') $$,
  '23503', null,
  'a version cannot attach to another office''s entry'
);

select * from finish();
rollback;
