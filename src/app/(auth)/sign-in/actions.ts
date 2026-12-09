"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ensureWorkspace } from "@/lib/auth/owner";
import { describeAuthError, isOwnerEmail, normalizeCode, normalizeEmail, safeNextPath } from "@/lib/auth/rules";
import { env } from "@/lib/config/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { SignInState } from "./state";

/**
 * Email-code sign-in, one action with three intents: request, verify, restart.
 *
 * Non-owner addresses get exactly the same response as the owner ("a code is on its way"),
 * but no email is sent, so the form never confirms which address owns the office.
 * Previous state arrives from the browser, so nothing in it is trusted without re-checking.
 */
export async function signInAction(previous: SignInState, formData: FormData): Promise<SignInState> {
  const intent = String(formData.get("intent") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? previous.next ?? ""));

  if (intent === "restart") return { step: "email", email: previous.email, next };

  if (intent === "request" || intent === "resend") {
    const raw = intent === "resend" ? previous.email : String(formData.get("email") ?? "");
    const parsed = z.email().safeParse(normalizeEmail(raw));
    if (!parsed.success) {
      return { step: "email", email: raw, next, error: "That doesn't look like an email address." };
    }
    const email = parsed.data;

    if (isOwnerEmail(email, env().APP_OWNER_EMAIL)) {
      const supabase = await createServerSupabase();
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (error) return { step: intent === "resend" ? "code" : "email", email, next, error: describeAuthError(error) };
    }
    return {
      step: "code",
      email,
      next,
      notice: intent === "resend" ? "A new code is on its way." : undefined,
    };
  }

  if (intent === "verify") {
    const token = normalizeCode(String(formData.get("code") ?? ""));
    const email = normalizeEmail(previous.email ?? "");
    if (!token) return { step: "code", email, next, error: "Enter the 6-digit code from the email." };

    const wrongCode = { step: "code" as const, email, next, error: describeAuthError({ code: "otp_expired" }) };
    if (!z.email().safeParse(email).success || !isOwnerEmail(email, env().APP_OWNER_EMAIL)) return wrongCode;

    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error) return { step: "code", email, next, error: describeAuthError(error) };
    if (!data.user) return wrongCode;

    try {
      await ensureWorkspace(supabase, data.user.id);
    } catch {
      return { step: "code", email, next, error: "Signed in, but the workspace couldn't be set up. Try again." };
    }
    redirect(next);
  }

  return { ...previous, error: "Something went wrong. Start again." };
}
