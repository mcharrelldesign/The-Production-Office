-- ─────────────────────────────────────────────────────────────────────────────
-- 0003 · The Advance: projects, ideas (captures) and tags
--
-- Projects are first-class (Docs/architecture.md): something made or being
-- explored. Disclosure is owner-set, never inferred; 'private' projects never
-- enter AI context. Ideas are raw captures; they can stand alone or belong to
-- a project. Every row carries workspace_id, and composite foreign keys keep
-- links inside one workspace.
--
-- Access: any member (owner or editor) can do the work. Nothing here lets a
-- row change workspace: updates are granted column by column.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Projects ────────────────────────────────────────────────────────────────
create table public.projects (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  title           text not null check (char_length(btrim(title)) between 1 and 160),
  summary         text check (summary is null or char_length(summary) <= 4000),
  kind            text not null default 'other'
                    check (kind in ('product', 'prototype', 'experiment', 'tool', 'writing', 'research', 'other')),
  stage           text not null default 'exploring'
                    check (stage in ('exploring', 'in_progress', 'released', 'paused', 'archived')),
  disclosure      text not null default 'private'
                    check (disclosure in ('private', 'abstract_only', 'public')),
  verified_facts  text[] not null default '{}',
  links           text[] not null default '{}',
  started_on      date,
  released_on     date,
  created_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (workspace_id, id)
);

comment on table public.projects is
  'Things made or being explored. Disclosure controls what may reach AI context and public output.';
comment on column public.projects.verified_facts is
  'Owner-written facts. The only facts the AI may state about what happened.';

create index projects_workspace_idx on public.projects (workspace_id, updated_at desc);
create unique index projects_unique_title on public.projects (workspace_id, lower(btrim(title)));

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ── Ideas ───────────────────────────────────────────────────────────────────
create table public.ideas (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  raw_text      text not null check (char_length(btrim(raw_text)) between 1 and 10000),
  source_url    text check (
                  source_url is null
                  or (source_url ~* '^https?://[^\s]+$' and char_length(source_url) <= 2048)
                ),
  project_id    uuid,
  origin        text not null default 'capture' check (origin in ('capture', 'import')),
  state         text not null default 'inbox' check (state in ('inbox', 'marinating', 'archived')),
  search        tsvector generated always as (
                  to_tsvector('english', raw_text || ' ' || coalesce(source_url, ''))
                ) stored,
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, project_id)
    references public.projects (workspace_id, id) on delete set null (project_id)
);

comment on table public.ideas is
  'Captures from the Advance: half-formed thoughts, observations, notes and links. Untrusted text.';

create index ideas_workspace_state_idx on public.ideas (workspace_id, state, created_at desc);
create index ideas_project_idx on public.ideas (project_id) where project_id is not null;
create index ideas_search_idx on public.ideas using gin (search);

create trigger ideas_set_updated_at
  before update on public.ideas
  for each row execute function public.set_updated_at();

-- ── Tags ────────────────────────────────────────────────────────────────────
create table public.tags (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  name          text not null check (name = lower(btrim(name)) and char_length(name) between 1 and 40),
  created_at    timestamptz not null default now(),
  unique (workspace_id, name),
  unique (workspace_id, id)
);

create table public.idea_tags (
  workspace_id  uuid not null,
  idea_id       uuid not null,
  tag_id        uuid not null,
  created_at    timestamptz not null default now(),
  primary key (idea_id, tag_id),
  foreign key (workspace_id, idea_id) references public.ideas (workspace_id, id) on delete cascade,
  foreign key (workspace_id, tag_id) references public.tags (workspace_id, id) on delete cascade
);

create index idea_tags_tag_idx on public.idea_tags (tag_id);

-- ── Row level security ──────────────────────────────────────────────────────
alter table public.projects enable row level security;
alter table public.ideas enable row level security;
alter table public.tags enable row level security;
alter table public.idea_tags enable row level security;

revoke all on public.projects, public.ideas, public.tags, public.idea_tags from anon, authenticated;

-- Projects: no delete in Milestone One (archive by stage instead).
grant select on public.projects to authenticated;
grant insert (id, workspace_id, title, summary, kind, stage, disclosure, verified_facts, links, started_on, released_on)
  on public.projects to authenticated;
grant update (title, summary, kind, stage, disclosure, verified_facts, links, started_on, released_on)
  on public.projects to authenticated;

-- Ideas: delete is allowed (a capture can hold something that shouldn't be kept).
grant select, delete on public.ideas to authenticated;
grant insert (id, workspace_id, raw_text, source_url, project_id) on public.ideas to authenticated;
grant update (raw_text, source_url, project_id, state) on public.ideas to authenticated;

grant select on public.tags to authenticated;
grant insert (id, workspace_id, name) on public.tags to authenticated;

grant select, delete on public.idea_tags to authenticated;
grant insert (workspace_id, idea_id, tag_id) on public.idea_tags to authenticated;

create policy "Members read projects"
  on public.projects for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members add projects"
  on public.projects for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));
create policy "Members edit projects"
  on public.projects for update to authenticated
  using ((select public.is_workspace_member(workspace_id)))
  with check ((select public.is_workspace_member(workspace_id)));

create policy "Members read ideas"
  on public.ideas for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members capture ideas"
  on public.ideas for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));
create policy "Members edit ideas"
  on public.ideas for update to authenticated
  using ((select public.is_workspace_member(workspace_id)))
  with check ((select public.is_workspace_member(workspace_id)));
create policy "Members delete ideas"
  on public.ideas for delete to authenticated
  using ((select public.is_workspace_member(workspace_id)));

create policy "Members read tags"
  on public.tags for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members add tags"
  on public.tags for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));

create policy "Members read idea tags"
  on public.idea_tags for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Members tag ideas"
  on public.idea_tags for insert to authenticated
  with check ((select public.is_workspace_member(workspace_id)));
create policy "Members untag ideas"
  on public.idea_tags for delete to authenticated
  using ((select public.is_workspace_member(workspace_id)));
