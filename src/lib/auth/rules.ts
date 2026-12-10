/**
 * Pure authentication rules, shared by the proxy, server actions and the data access layer.
 * No I/O here, so every rule is unit-tested.
 */

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Is this the workspace owner (APP_OWNER_EMAIL)? Case-insensitive; an unset owner matches no one. */
export function isOwnerEmail(email: string | null | undefined, ownerEmail: string | null | undefined): boolean {
  if (!email || !ownerEmail) return false;
  return normalizeEmail(email) === normalizeEmail(ownerEmail);
}

/** Routes that never require a session. Everything else needs a member of the workspace. */
export function isPublicPath(pathname: string): boolean {
  return pathname === "/sign-in" || pathname === "/system" || pathname.startsWith("/system/");
}

export const HOME_PATH = "/office";

/**
 * Where to go after sign-in. Only same-site absolute paths are honoured, so a crafted
 * ?next= can't bounce the owner to another site.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return HOME_PATH;
  if (/[\u0000-\u001f]/.test(next)) return HOME_PATH;
  if (next === "/sign-in" || next.startsWith("/sign-in?")) return HOME_PATH;
  return next;
}

/**
 * Email codes are 6–10 digits (Supabase's "Email OTP Length"; local config uses 6, hosted
 * projects default to 8). People paste them with spaces or dashes.
 */
export function normalizeCode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "");
  return /^\d{6,10}$/.test(digits) ? digits : null;
}

type AuthErrorLike = { code?: string | null; status?: number | null; name?: string | null; message?: string | null };

/**
 * The database's sign-up guard refused an address with no invitation. The sign-in form
 * treats this exactly like success, so it never reveals who has been invited.
 */
export function isInvitationRefusal(error: AuthErrorLike): boolean {
  return error.status === 403 && /invitation only/i.test(error.message ?? "");
}

/**
 * Plain-language messages for Supabase Auth failures. Raw provider messages never reach the UI.
 */
export function describeAuthError(error: AuthErrorLike): string {
  const code = error.code ?? "";
  if (code === "otp_expired" || code === "invalid_credentials" || code === "token_not_found") {
    return "That code is wrong or has expired. Request a new one.";
  }
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error.status === 429) {
    return "Too many attempts. Wait a minute, then try again.";
  }
  if (code === "signup_disabled" || code === "otp_disabled" || code === "user_not_found") {
    return "This address can't sign in yet. Ask the owner for an invitation.";
  }
  if (/sending .*email|smtp/i.test(error.message ?? "")) {
    return "The code email couldn't be sent. Check the email (SMTP) settings in Supabase.";
  }
  if (error.name === "AuthRetryableFetchError" || error.status === 0) {
    return "Can't reach the sign-in service. Check the connection, or that Supabase is running.";
  }
  return "Sign-in isn't available right now. Try again in a minute.";
}
