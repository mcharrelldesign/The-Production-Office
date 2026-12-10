"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { completeSignIn } from "@/lib/auth/access";
import { describeAuthError, isInvitationRefusal, normalizeCode, normalizeEmail, safeNextPath } from "@/lib/auth/rules";
import { createServerSupabase } from "@/lib/supabase/server";
import type { SignInState } from "./state";

/**
 * Email-code sign-in, one action with three intents: request, verify, restart.
 *
 * Every address gets the same response ("if that address can sign in, a code is on its way").
 * New accounts are only created for invited addresses (the database's sign-up guard refuses
 * the rest), and that refusal is shown exactly like success, so the form never reveals
 * who has been invited.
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

    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error && !isInvitationRefusal(error)) {
      return { step: intent === "resend" ? "code" : "email", email, next, error: describeAuthError(error) };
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
    if (!token) return { step: "code", email, next, error: "Enter the code from the email. It's 6 to 10 digits." };

    const wrongCode = { step: "code" as const, email, next, error: describeAuthError({ code: "otp_expired" }) };
    if (!z.email().safeParse(email).success) return wrongCode;

    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error) return { step: "code", email, next, error: describeAuthError(error) };
    if (!data.user) return wrongCode;

    try {
      await completeSignIn(supabase, data.user.id, email);
    } catch {
      return { step: "code", email, next, error: "Signed in, but the workspace couldn't be set up. Try again." };
    }
    redirect(next);
  }

  return { ...previous, error: "Something went wrong. Start again." };
}
