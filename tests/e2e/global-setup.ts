import { E2E_OWNER } from "../../playwright.config";
import { adminClient } from "./support/local-supabase";

/** Make sure the fictional e2e owner exists (sign-ups are disabled, so tests create it). */
export default async function globalSetup() {
  const { error } = await adminClient().auth.admin.createUser({ email: E2E_OWNER, email_confirm: true });
  if (error && !/already|exists|registered/i.test(error.message)) throw error;
}
