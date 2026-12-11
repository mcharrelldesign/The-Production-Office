-- ─────────────────────────────────────────────────────────────────────────────
-- 0005 · The Whiteboard: generation runs, concepts, their sources, feedback
--
-- A generation run records what was asked, of which provider, and exactly what
-- context it was given (Rider versions, ideas, projects). Concepts are editorial
-- angles proposed by a run; each cites its sources. Feedback is append-only.
--
-- Access: members do the work. Concept content is written once by the server
-- when a run succeeds; afterwards only its state changes. State changes are
-- stamped with who and when by a trigger, and can never return to 'proposed'.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Generation runs ─────────────────────────────────────────────────────────
create table public.generation_runs (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null references public.workspaces (id) on delete cascade,
  task              text not null check (task in ('generate_concepts')),
  provider          text not null check (provider in ('mock', 'openai')),
  model             text not null check (char_length(model) between 1 and 120),
  prompt_version    text not null check (char_length(prompt_version) between 1 and 40),
  request           jsonb not null default '{}'::jsonb check (jsonb_typeof(request) = 'object'),
  context_manifest  jsonb not null default '{}'::jsonb check (jsonb_typeof(context_manifest) = 'object'),
  state             text not null default 'running' check (state in ('running', 'succeeded', 'failed')),
  usage             jsonb check (usage is null or jsonb_typeof(usage) = 'object'),
  error_summary     text check (error_summary is null or char_length(error_summary) <= 500),
  idempotency_key   text not null check (char_length(idempotency_key) between 8 and 80),
  started_by        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  finished_at       timestamptz,
  unique (workspace_id, idempotency_key),
  unique (workspace_id, id)
);

comment on table public.generation_runs is
  'One call to a creative provider: what was asked, the exact context used, and the outcome.';

create index generation_runs_recent_idx on public.generation_runs (workspace_id, created_at desc);

-- ── Concepts ────────────────────────────────────────────────────────────────
create table public.concepts (
  id                 uuid primary key default gen_random_uuid(),
  workspace_id       uuid not null,
  generation_run_id  uuid not null,
  title              text not null check (char_length(btrim(title)) between 1 and 200),
  hook               text not null check (char_length(btrim(hook)) between 1 and 600),
  premise            text not null check (char_length(premise) <= 2000),
  audience           text not null check (char_length(audience) <= 600),
  why_it_matters     text not null check (char_length(why_it_matters) <= 1200),
  visual_direction   text not null check (char_length(visual_direction) <= 1200),
  series             text check (series is null or series in ('shit_should_be_easier', 'so_i_built_a_thing', 'nobody_asked', 'field_notes')),
  nature             text not null
                       check (nature in ('observation', 'fictional_concept', 'proposed_product', 'work_in_progress', 'completed_work')),
  outputs            jsonb not null check (jsonb_typeof(outputs) = 'array' and jsonb_array_length(outputs) between 1 and 3),
  primary_output     text not null
                       check (primary_output in ('instagram_post', 'linkedin_post', 'article', 'essay', 'case_study',
                                                 'interactive_demo', 'public_beta', 'resource', 'product', 'feedback_request')),
  social_format      text check (social_format is null or social_format in ('carousel', 'single_image', 'reel_script', 'text')),
  claim_flags        jsonb not null default '[]'::jsonb check (jsonb_typeof(claim_flags) = 'array'),
  quality_flags      jsonb not null default '[]'::jsonb check (jsonb_typeof(quality_flags) = 'array'),
  state              text not null default 'proposed' check (state in ('proposed', 'shortlisted', 'marinating', 'rejected')),
  decided_by         uuid references auth.users (id) on delete set null,
  decided_at         timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, generation_run_id) references public.generation_runs (workspace_id, id) on delete cascade
);

comment on table public.concepts is
  'Editorial angles proposed by a generation run. Model output: untrusted, rendered as text only.';

create index concepts_workspace_state_idx on public.concepts (workspace_id, state, created_at desc);
create index concepts_run_idx on public.concepts (generation_run_id);

create trigger concepts_set_updated_at
  before update on public.concepts
  for each row execute function public.set_updated_at();

-- Decisions: stamp who and when; a decided concept never returns to 'proposed'.
create function public.stamp_concept_decision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.state is distinct from old.state then
    if new.state = 'proposed' then
      raise exception 'A decided concept cannot return to proposed' using errcode = '22023';
    end if;
    new.decided_by := auth.uid();
    new.decided_at := now();
  end if;
  return new;
end;
$$;

create trigger concepts_stamp_decision
  before update of state on public.concepts
  for each row execute function public.stamp_concept_decision();

revoke execute on function public.stamp_concept_decision() from public, anon, authenticated;

-- ── Concept sources: exactly one of idea / project ──────────────────────────
create table public.concept_sources (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null,
  concept_id    uuid not null,
  idea_id       uuid,
  project_id    uuid,
  check (num_nonnulls(idea_id, project_id) = 1),
  foreign key (workspace_id, concept_id) references public.concepts (workspace_id, id) on delete cascade,
  foreign key (workspace_id, idea_id) references public.ideas (workspace_id, id) on delete cascade,
  foreign key (workspace_id, project_id) references public.projects (workspace_id, id) on delete cascade
);

create index concept_sources_concept_idx on public.concept_sources (concept_id);
create index concept_sources_idea_idx on public.concept_sources (idea_id) where idea_id is not null;

-- ── Feedback: append-only ───────────────────────────────────────────────────
create table public.feedback (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces (id) on delete cascade,
  concept_id       uuid,
  idea_id          uuid,
  decision         text not null check (decision in ('shortlisted', 'marinating', 'rejected', 'note')),
  note             text check (note is null or char_length(note) <= 2000),
  reasons          text[] not null default '{}',
  suggest_as_rule  boolean not null default false,
  created_by       uuid default auth.uid() references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  check (num_nonnulls(concept_id, idea_id) = 1),
  foreign key (workspace_id, concept_id) references public.concepts (workspace_id, id) on delete cascade,
  foreign key (workspace_id, idea_id) references public.ideas (workspace_id, id) on delete cascade
);

comment on table public.feedback is
  'Decisions and notes, append-only. Feedback informs the Rider only when the owner promotes it.';

create index feedback_concept_idx on public.feedback (concept_id) where concept_id is not null;

-- ── Row level security ──────────────────────────────────────────────────────
alter table public.generation_runs enable row level security;
alter table public.concepts enable row level security;
alter table public.concept_sources enable row level security;
alter table public.feedback enable row level security;

revoke all on public.generation_runs, public.concepts, public.concept_sources, public.feedback from anon, authenticated;

grant select on public.generation_runs to authenticated;
grant insert (id, workspace_id, task, provider, model, prompt_version, request, context_manifest, idempotency_key)
  on public.generation_runs to authenticated;
grant update (state, usage, error_summary, finished_at) on public.generation_runs to authenticated;

grant select on public.concepts to authenticated;
grant insert (id, workspace_id, generation_run_id, title, hook, premise, audience, why_it_matters, visual_direction,
              series, nature, outputs, primary_output, social_format, claim_flags, quality_flags)
  on public.concepts to authenticated;
grant update (state) on public.concepts to authenticated;

grant select on public.concept_sources to authenticated;
grant insert (workspace_id, concept_id, idea_id, project_id) on public.concept_sources to authenticated;

grant select on public.feedback to authenticated;
grant insert (workspace_id, concept_id, idea_id, decision, note, reasons, suggest_as_rule) on public.feedback to authenticated;

create policy "Members read runs" on public.generation_runs for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members start runs" on public.generation_runs for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));
create policy "Members finish runs" on public.generation_runs for update to authenticated
  using ((select public.is_workspace_member(workspace_id)))
  with check ((select public.is_workspace_member(workspace_id)));

create policy "Members read concepts" on public.concepts for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members save concepts" on public.concepts for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));
create policy "Members decide on concepts" on public.concepts for update to authenticated
  using ((select public.is_workspace_member(workspace_id)))
  with check ((select public.is_workspace_member(workspace_id)));

create policy "Members read concept sources" on public.concept_sources for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members record concept sources" on public.concept_sources for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));

create policy "Members read feedback" on public.feedback for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members give feedback" on public.feedback for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));
