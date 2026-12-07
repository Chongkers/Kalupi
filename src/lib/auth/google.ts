"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/next";
import { siteOrigin } from "@/lib/auth/site-origin";
import { createClient } from "@/lib/supabase/server";

export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(formData.get("next"));
  if (process.env.GOOGLE_AUTH_ENABLED !== "true") {
    redirect(`/login?${new URLSearchParams({ notice: "google-sign-in-failed", next })}`);
  }

  const callback = new URL("/auth/google/callback", await siteOrigin());
  if (next !== "/app") callback.searchParams.set("next", next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.href, queryParams: { prompt: "select_account" } },
  });

  if (error || !data.url) {
    redirect(`/login?${new URLSearchParams({ notice: "google-sign-in-failed", next })}`);
  }
  redirect(data.url);
}
