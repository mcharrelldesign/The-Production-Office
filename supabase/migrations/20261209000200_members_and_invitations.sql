-- ─────────────────────────────────────────────────────────────────────────────
-- 0002 · Shared workspaces: members and invitations
--
-- The owner invites people by email. Invited people sign in with an email code
-- and become members, who can read and edit the workspace's work. Only the owner
-- manages members and workspace settings.
--
-- Sign-ups: Supabase calls public.hook_before_user_created before creating any
-- account (supabase/config.jsonc → auth.hook). It rejects every address without a
-- pending invitation, so the app never needs the service-role key to add people.
-- The owner account itself is created deliberately (setup script / dashboard).
--
-- Every later table: workspace_id + policies using is_workspace_member() for
-- work, is_workspace_owner() for administration.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Members ─────────────────────────────────────────────────────────────────
create table public.workspace_members (
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  role          text not null check (role in ('owner', 'editor')),
  email         text not null check (email = lower(btrim(email)) and email like '%@%'),
  added_by      uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

comment on table public.workspace_members is
  'Who can use a workspace. The owner row is created with the workspace; editors join by invitation.';

create index workspace_members_user_idx on public.workspace_members (user_id);

-- Exactly one owner row per workspace, and it matches workspaces.owner_id.
create unique index workspace_members_one_owner on public.workspace_members (workspace_id) where role = 'owner';

-- ── Invitations ─────────────────────────────────────────────────────────────
create table public.workspace_invitations (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  email         text not null check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role          text not null default 'editor' check (role = 'editor'),
  invited_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  accepted_at   timestamptz,
  accepted_by   uuid references auth.users (id) on delete set null,
  unique (workspace_id, email)
);

comment on table public.workspace_invitations is
  'Email allowlist. A pending invitation lets that address create an account and join on first sign-in. '
  'Accepted invitations stay as a record; removing a member does not let them rejoin unless re-invited.';

-- ── Helpers (SECURITY DEFINER so policies don't recurse through RLS) ───────
create function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = target_workspace
      and m.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_workspace_member(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;

-- The owner row, created alongside every workspace.
create function public.add_workspace_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role, email, added_by)
  select new.id, new.owner_id, 'owner', lower(u.email), new.owner_id
  from auth.users u
  where u.id = new.owner_id;
  return new;
end;
$$;

create trigger workspaces_add_owner_member
  after insert on public.workspaces
  for each row execute function public.add_workspace_owner_member();

-- Workspaces created before this migration.
insert into public.workspace_members (workspace_id, user_id, role, email, added_by)
select w.id, w.owner_id, 'owner', lower(u.email), w.owner_id
from public.workspaces w
join auth.users u on u.id = w.owner_id
on conflict do nothing;

-- Turn the caller's pending invitations into memberships. Called by the app right
-- after sign-in. Uses the verified email on the auth record, never a client value.
create function public.accept_invitations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  caller_email text;
  joined integer := 0;
begin
  if caller is null then
    return 0;
  end if;

  select lower(u.email) into caller_email
  from auth.users u
  where u.id = caller and u.email_confirmed_at is not null;

  if caller_email is null then
    return 0;
  end if;

  with pending as (
    update public.workspace_invitations i
    set accepted_at = now(), accepted_by = caller
    where i.email = caller_email and i.accepted_at is null
    returning i.workspace_id, i.role, i.invited_by
  )
  insert into public.workspace_members (workspace_id, user_id, role, email, added_by)
  select p.workspace_id, caller, p.role, caller_email, p.invited_by
  from pending p
  on conflict (workspace_id, user_id) do nothing;

  get diagnostics joined = row_count;
  return joined;
end;
$$;

revoke execute on function public.accept_invitations() from public, anon;
grant execute on function public.accept_invitations() to authenticated;

-- ── Sign-up guard (Supabase Auth hook) ─────────────────────────────────────
-- Runs inside Supabase Auth before an account is created, for every route that
-- creates one. Returns {} to allow, or an error object to refuse.
create function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_email text := lower(btrim(coalesce(event -> 'user' ->> 'email', '')));
begin
  if new_email <> '' and exists (
    select 1 from public.workspace_invitations i
    where i.email = new_email and i.accepted_at is null
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'Sign-ups are by invitation only.')
  );
end;
$$;

revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;

-- ── Row level security ──────────────────────────────────────────────────────
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;

revoke all on public.workspace_members from anon, authenticated;
revoke all on public.workspace_invitations from anon, authenticated;
grant select, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.workspace_invitations to authenticated;
-- Members are added only by accept_invitations() and the owner trigger.

create policy "Members see who else is in their workspace"
  on public.workspace_members for select to authenticated
  using ((select public.is_workspace_member(workspace_id)));

create policy "Owners remove editors"
  on public.workspace_members for delete to authenticated
  using (role = 'editor' and (select public.is_workspace_owner(workspace_id)));

create policy "Owners see invitations"
  on public.workspace_invitations for select to authenticated
  using ((select public.is_workspace_owner(workspace_id)));

create policy "Owners invite people"
  on public.workspace_invitations for insert to authenticated
  with check (
    (select public.is_workspace_owner(workspace_id))
    and invited_by = (select auth.uid())
    and accepted_at is null
    and accepted_by is null
  );

-- Re-inviting someone who was removed resets their invitation to pending.
create policy "Owners renew invitations"
  on public.workspace_invitations for update to authenticated
  using ((select public.is_workspace_owner(workspace_id)))
  with check ((select public.is_workspace_owner(workspace_id)) and accepted_by is null);

create policy "Owners withdraw invitations"
  on public.workspace_invitations for delete to authenticated
  using ((select public.is_workspace_owner(workspace_id)));

-- Workspaces: members can now read the workspace they belong to.
create policy "Members read their workspace"
  on public.workspaces for select to authenticated
  using ((select public.is_workspace_member(id)));

-- Trigger functions are not callable by API roles.
revoke execute on function public.add_workspace_owner_member() from public, anon, authenticated;

-- Only someone who belongs to no workspace may create one (the owner, once).
-- Editors can't spin up workspaces of their own through the API.
create function public.has_any_membership()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.workspace_members m where m.user_id = (select auth.uid()));
$$;

revoke execute on function public.has_any_membership() from public, anon;
grant execute on function public.has_any_membership() to authenticated;

drop policy "Owners create their own workspace" on public.workspaces;
create policy "Owners create their first workspace"
  on public.workspaces for insert to authenticated
  with check (owner_id = (select auth.uid()) and not (select public.has_any_membership()));
