-- ─────────────────────────────────────────────────────────────────────────────
-- 0001 · Workspaces and ownership
--
-- One workspace per owner. Every user-owned table added later carries a
-- workspace_id and is protected by public.is_workspace_owner(workspace_id).
-- Sign-ups are disabled at the auth layer (supabase/config.jsonc, and the
-- hosted project's Auth settings); the app additionally checks APP_OWNER_EMAIL.
-- ─────────────────────────────────────────────────────────────────────────────

-- Shared: keep updated_at honest on every table that has one.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null unique references auth.users (id) on delete cascade,
  name        text not null default 'So Much! Studios'
                check (char_length(btrim(name)) between 1 and 120),
  timezone    text not null default 'America/New_York',
  settings    jsonb not null default '{}'::jsonb
                check (jsonb_typeof(settings) = 'object'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.workspaces is
  'The owner''s workspace. Single owner, single workspace in Milestone One.';

-- Reject unknown IANA time zones (a CHECK cannot query pg_timezone_names).
create function public.validate_workspace_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger workspaces_validate_timezone
  before insert or update of timezone on public.workspaces
  for each row execute function public.validate_workspace_timezone();

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

-- Owner can never be reassigned through the API.
create function public.prevent_owner_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Workspace ownership cannot be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger workspaces_prevent_owner_change
  before update of owner_id on public.workspaces
  for each row execute function public.prevent_owner_change();

-- ── Row level security ──────────────────────────────────────────────────────
alter table public.workspaces enable row level security;

revoke all on public.workspaces from anon;
revoke all on public.workspaces from authenticated;
grant select, insert, update on public.workspaces to authenticated;
-- No delete grant: deleting a workspace is an explicit, out-of-band operation.

create policy "Owners read their workspace"
  on public.workspaces for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners create their own workspace"
  on public.workspaces for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners update their workspace"
  on public.workspaces for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- ── Ownership helper for every later table's policies ──────────────────────
-- SECURITY DEFINER so policies on child tables don't recurse through workspaces' RLS.
create function public.is_workspace_owner(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspaces w
    where w.id = target_workspace
      and w.owner_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_workspace_owner(uuid) from public, anon;
grant execute on function public.is_workspace_owner(uuid) to authenticated;

-- Trigger functions are not callable by API roles.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.validate_workspace_timezone() from public, anon, authenticated;
revoke execute on function public.prevent_owner_change() from public, anon, authenticated;
