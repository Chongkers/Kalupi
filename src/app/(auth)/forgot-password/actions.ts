"use server";

import { siteOrigin } from "@/lib/auth/site-origin";
import { createClient } from "@/lib/supabase/server";

export type ForgotState = { error?: string; sentTo?: string };

export async function sendResetLink(_prevState: ForgotState, formData: FormData): Promise<ForgotState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) {
    return { error: "Enter your email." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/reset-password`,
  });

  // Show throttling and service failures while keeping account lookup results private.
  if (error?.status === 429) {
    return { error: "Too many emails sent. Wait a few minutes and try again." };
  }
  if (error && (!error.status || error.status >= 500)) {
    return { error: "We couldn’t request a reset link right now. Try again in a few minutes." };
  }

  return { sentTo: email };
}
