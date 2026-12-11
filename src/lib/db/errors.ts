/** A database read that failed: its code and the database's own wording (never user content). */
export type DbProblem = { code?: string; message?: string };

/**
 * Plain-language reason a page couldn't load. The missing-table case is the usual one
 * after a deploy that ran ahead of its migration, so it says how to fix it.
 */
export function describeLoadProblem(problem: DbProblem): string {
  const code = problem.code ?? "";
  const detail = (problem.message ?? "").slice(0, 160);
  if (code === "42P01" || code === "PGRST205" || code === "PGRST200" || /could not find/i.test(detail)) {
    return `The database is missing tables this page needs. Run supabase/hosted-setup.sql in the Production Office project's SQL Editor. (${code}: ${detail})`;
  }
  return `The database didn't answer (${code || "no response"}). Reload the page to try again.`;
}
