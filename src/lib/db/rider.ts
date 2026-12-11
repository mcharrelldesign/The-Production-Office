import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { RiderKind, RiderStatus } from "@/lib/domain/vocabulary";
import type { DbProblem } from "./errors";

/** Reads for the Rider. RLS lets every member read; only the owner writes. */

export type RiderVersion = {
  id: string;
  number: number;
  body: string;
  status: RiderStatus;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
};

export type RiderEntry = {
  id: string;
  title: string;
  kind: RiderKind;
  position: number;
  archivedAt: string | null;
  current: RiderVersion | null;
};

const VERSION_FIELDS = "id, version_number, body, status, note, created_at, created_by";

type VersionRow = {
  id: string;
  version_number: number;
  body: string;
  status: string;
  note: string | null;
  created_at: string;
  created_by: string | null;
};

function toVersion(row: VersionRow): RiderVersion {
  return {
    id: row.id,
    number: row.version_number,
    body: row.body,
    status: row.status as RiderStatus,
    note: row.note,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

/** Every entry with only its current (highest-numbered) version. */
export async function listRiderEntries(
  supabase: ServerSupabase,
  workspaceId: string,
): Promise<{ entries: RiderEntry[]; failed: false | DbProblem }> {
  const { data, error } = await supabase
    .from("rider_entries")
    .select(`id, title, kind, position, archived_at, rider_entry_versions(${VERSION_FIELDS})`)
    .eq("workspace_id", workspaceId)
    .order("position")
    .order("created_at")
    .order("version_number", { referencedTable: "rider_entry_versions", ascending: false })
    .limit(1, { referencedTable: "rider_entry_versions" });
  if (error) {
    console.error("rider.list failed", { code: error.code });
    return { entries: [], failed: error };
  }
  return {
    failed: false,
    entries: data.map((row) => ({
      id: row.id,
      title: row.title,
      kind: row.kind as RiderKind,
      position: row.position,
      archivedAt: row.archived_at,
      current: row.rider_entry_versions[0] ? toVersion(row.rider_entry_versions[0]) : null,
    })),
  };
}

/** One entry with its full history, newest first. */
export async function getRiderEntry(
  supabase: ServerSupabase,
  workspaceId: string,
  id: string,
): Promise<(RiderEntry & { versions: RiderVersion[] }) | null> {
  const { data } = await supabase
    .from("rider_entries")
    .select(`id, title, kind, position, archived_at, rider_entry_versions(${VERSION_FIELDS})`)
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .order("version_number", { referencedTable: "rider_entry_versions", ascending: false })
    .maybeSingle();
  if (!data) return null;
  const versions = data.rider_entry_versions.map(toVersion);
  return {
    id: data.id,
    title: data.title,
    kind: data.kind as RiderKind,
    position: data.position,
    archivedAt: data.archived_at,
    current: versions[0] ?? null,
    versions,
  };
}
