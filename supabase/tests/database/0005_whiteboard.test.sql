-- The Whiteboard: runs, concepts, sources and feedback. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

insert into auth.users (id, email, aud, role, email_confirmed_at)
values
  ('f1111111-0000-0000-0000-000000000001', 'wb-owner@example.test', 'authenticated', 'authenticated', now()),
  ('f1111111-0000-0000-0000-000000000002', 'wb-editor@example.test', 'authenticated', 'authenticated', now()),
  ('f2222222-0000-0000-0000-000000000001', 'wb-other@example.test', 'authenticated', 'authenticated', now());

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

select pg_temp.act_as('f1111111-0000-0000-0000-000000000001');
insert into public.workspaces (id, owner_id) values ('ffffffff-0000-0000-0000-00000000000f', 'f1111111-0000-0000-0000-000000000001');
select pg_temp.act_as('f2222222-0000-0000-0000-000000000001');
insert into public.workspaces (id, owner_id) values ('fbbbbbbb-0000-0000-0000-00000000000b', 'f2222222-0000-0000-0000-000000000001');
insert into public.ideas (id, workspace_id, raw_text) values ('fbbbbbbb-0000-0000-0000-0000000000e1', 'fbbbbbbb-0000-0000-0000-00000000000b', 'Other office idea');

select pg_temp.as_postgres();
insert into public.workspace_members (workspace_id, user_id, role, email)
values ('ffffffff-0000-0000-0000-00000000000f', 'f1111111-0000-0000-0000-000000000002', 'editor', 'wb-editor@example.test');

-- ── A run and its concept, as an editor ─────────────────────────────────────
select pg_temp.act_as('f1111111-0000-0000-0000-000000000002');
insert into public.ideas (id, workspace_id, raw_text)
values ('ffffffff-0000-0000-0000-0000000000e1', 'ffffffff-0000-0000-0000-00000000000f', 'Morning group text');

select lives_ok(
  $$ insert into public.generation_runs (id, workspace_id, task, provider, model, prompt_version, idempotency_key)
     values ('ffffffff-0000-0000-0000-0000000000a1', 'ffffffff-0000-0000-0000-00000000000f',
             'generate_concepts', 'mock', 'mock-1', 'concepts-v1', 'key-00000001') $$,
  'a member can start a run'
);
select throws_ok(
  $$ insert into public.generation_runs (workspace_id, task, provider, model, prompt_version, idempotency_key)
     values ('ffffffff-0000-0000-0000-00000000000f', 'generate_concepts', 'mock', 'mock-1', 'concepts-v1', 'key-00000001') $$,
  '23505', null,
  'the same idempotency key cannot start a second run'
);
select lives_ok(
  $$ insert into public.concepts (id, workspace_id, generation_run_id, title, hook, premise, audience, why_it_matters,
                                 visual_direction, nature, outputs, primary_output)
     values ('ffffffff-0000-0000-0000-0000000000c1', 'ffffffff-0000-0000-0000-00000000000f', 'ffffffff-0000-0000-0000-0000000000a1',
             'Group text', 'Why rewrite it?', 'p', 'a', 'w', 'v', 'observation',
             '[{"type": "instagram_post", "why": "x"}]', 'instagram_post') $$,
  'a concept can be saved against the run'
);
select throws_ok(
  $$ insert into public.concepts (workspace_id, generation_run_id, title, hook, premise, audience, why_it_matters,
                                 visual_direction, nature, outputs, primary_output)
     values ('ffffffff-0000-0000-0000-00000000000f', 'ffffffff-0000-0000-0000-0000000000a1',
             't', 'h', 'p', 'a', 'w', 'v', 'observation', '[]', 'instagram_post') $$,
  '23514', null,
  'a concept needs at least one proposed output'
);
select lives_ok(
  $$ insert into public.concept_sources (workspace_id, concept_id, idea_id)
     values ('ffffffff-0000-0000-0000-00000000000f', 'ffffffff-0000-0000-0000-0000000000c1', 'ffffffff-0000-0000-0000-0000000000e1') $$,
  'a concept cites its idea'
);
select throws_ok(
  $$ insert into public.concept_sources (workspace_id, concept_id)
     values ('ffffffff-0000-0000-0000-00000000000f', 'ffffffff-0000-0000-0000-0000000000c1') $$,
  '23514', null,
  'a source must name an idea or a project'
);
select throws_ok(
  $$ insert into public.concept_sources (workspace_id, concept_id, idea_id)
     values ('ffffffff-0000-0000-0000-00000000000f', 'ffffffff-0000-0000-0000-0000000000c1', 'fbbbbbbb-0000-0000-0000-0000000000e1') $$,
  '23503', null,
  'a concept cannot cite another office''s idea'
);

-- ── Decisions ───────────────────────────────────────────────────────────────
update public.concepts set state = 'shortlisted' where id = 'ffffffff-0000-0000-0000-0000000000c1';
select results_eq(
  $$ select state, decided_by from public.concepts where id = 'ffffffff-0000-0000-0000-0000000000c1' $$,
  $$ values ('shortlisted'::text, 'f1111111-0000-0000-0000-000000000002'::uuid) $$,
  'a decision is stamped with who made it'
);
select throws_ok(
  $$ update public.concepts set state = 'proposed' where id = 'ffffffff-0000-0000-0000-0000000000c1' $$,
  '22023', null,
  'a decided concept cannot return to proposed'
);
select throws_ok(
  $$ update public.concepts set hook = 'rewritten by hand' where id = 'ffffffff-0000-0000-0000-0000000000c1' $$,
  '42501', null,
  'generated content cannot be edited in place'
);
select throws_ok(
  $$ delete from public.concepts where id = 'ffffffff-0000-0000-0000-0000000000c1' $$,
  '42501', null,
  'concepts are rejected, not deleted'
);

-- ── Feedback ────────────────────────────────────────────────────────────────
select lives_ok(
  $$ insert into public.feedback (workspace_id, concept_id, decision, note)
     values ('ffffffff-0000-0000-0000-00000000000f', 'ffffffff-0000-0000-0000-0000000000c1', 'rejected', 'Too LinkedIn') $$,
  'a member can leave feedback'
);
select throws_ok(
  $$ update public.feedback set note = 'softer' $$,
  '42501', null,
  'feedback is append-only'
);

-- ── Other offices ───────────────────────────────────────────────────────────
select pg_temp.act_as('f2222222-0000-0000-0000-000000000001');
select is((select count(*)::int from public.concepts), 0, 'another office''s concepts are invisible');
select is((select count(*)::int from public.generation_runs), 0, 'and so are its runs');
select throws_ok(
  $$ insert into public.generation_runs (workspace_id, task, provider, model, prompt_version, idempotency_key)
     values ('ffffffff-0000-0000-0000-00000000000f', 'generate_concepts', 'mock', 'mock-1', 'concepts-v1', 'key-intruder') $$,
  '42501', null,
  'nobody can start a run in another office'
);

select * from finish();
rollback;
