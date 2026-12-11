export type RiderFormState = {
  errors?: Partial<Record<"title" | "kind" | "body" | "status" | "note" | "form", string>>;
  /** What was submitted, so a failed save doesn't lose typing. */
  values?: Partial<Record<"title" | "kind" | "body" | "status" | "note", string>>;
  /** Set on success, so the dialog can close. */
  saved?: number;
};
export const initialRiderFormState: RiderFormState = {};
