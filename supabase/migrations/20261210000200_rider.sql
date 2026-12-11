-- ─────────────────────────────────────────────────────────────────────────────
-- 0004 · The Rider: versioned brand knowledge
--
-- An entry (voice, series, boundaries…) is a mutable shell: title, kind,
-- order, archived. Its content lives in immutable versions, each marked
-- 'provisional' or 'approved'. The current version is the highest
-- version_number. Generation (a later slice) records the exact versions used.
--
-- Access: every member reads the Rider; only the owner changes it. Versions
-- can't be updated or deleted by anyone through the API.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.rider_entries (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 120),
  kind          text not null default 'other'
                  check (kind in ('direction', 'brand', 'series', 'voice', 'boundaries', 'channels', 'examples', 'preferences', 'other')),
  position      integer not null default 0,
  archived_at   timestamptz,
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, id)
);

comment on table public.rider_entries is
  'Brand knowledge sections. Content lives in rider_entry_versions; this row is the shell.';

create unique index rider_entries_unique_title on public.rider_entries (workspace_id, lower(btrim(title)));
create index rider_entries_order_idx on public.rider_entries (workspace_id, position, created_at);

create trigger rider_entries_set_updated_at
  before update on public.rider_entries
  for each row execute function public.set_updated_at();

create table public.rider_entry_versions (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null,
  entry_id        uuid not null,
  version_number  integer not null default 0, -- set by number_rider_version()
  body            text not null check (char_length(btrim(body)) between 1 and 20000),
  status          text not null default 'provisional' check (status in ('provisional', 'approved')),
  note            text check (note is null or char_length(note) <= 500),
  created_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (entry_id, version_number),
  foreign key (workspace_id, entry_id) references public.rider_entries (workspace_id, id) on delete cascade
);

comment on table public.rider_entry_versions is
  'Immutable snapshots of a Rider entry. Approval is a new version, never an edit.';

-- Number versions 1, 2, 3… per entry. A concurrent save loses on the unique key and retries.
create function public.number_rider_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select coalesce(max(v.version_number), 0) + 1
    into new.version_number
    from public.rider_entry_versions v
   where v.entry_id = new.entry_id;
  return new;
end;
$$;

create trigger rider_entry_versions_number
  before insert on public.rider_entry_versions
  for each row execute function public.number_rider_version();

-- Saving a version touches its entry, so "last changed" ordering works.
create function public.touch_rider_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.rider_entries set updated_at = now() where id = new.entry_id;
  return new;
end;
$$;

create trigger rider_entry_versions_touch
  after insert on public.rider_entry_versions
  for each row execute function public.touch_rider_entry();

revoke execute on function public.number_rider_version() from public, anon, authenticated;
revoke execute on function public.touch_rider_entry() from public, anon, authenticated;

-- ── Row level security ──────────────────────────────────────────────────────
alter table public.rider_entries enable row level security;
alter table public.rider_entry_versions enable row level security;

revoke all on public.rider_entries, public.rider_entry_versions from anon, authenticated;

grant select on public.rider_entries to authenticated;
grant insert (id, workspace_id, title, kind, position) on public.rider_entries to authenticated;
grant update (title, kind, position, archived_at) on public.rider_entries to authenticated;

grant select on public.rider_entry_versions to authenticated;
grant insert (id, workspace_id, entry_id, body, status, note) on public.rider_entry_versions to authenticated;
-- No update or delete grants: versions are immutable.

create policy "Members read the Rider"
  on public.rider_entries for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Owners add Rider entries"
  on public.rider_entries for insert to authenticated
  with check ((select public.is_workspace_owner(workspace_id)));
create policy "Owners edit Rider entries"
  on public.rider_entries for update to authenticated
  using ((select public.is_workspace_owner(workspace_id)))
  with check ((select public.is_workspace_owner(workspace_id)));

create policy "Members read Rider versions"
  on public.rider_entry_versions for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));
create policy "Owners save Rider versions"
  on public.rider_entry_versions for insert to authenticated
  with check ((select public.is_workspace_owner(workspace_id)));
