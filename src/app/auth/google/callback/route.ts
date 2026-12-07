import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/next";
import { LEGAL_VERSION } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get("next"));
  const loginParams = new URLSearchParams({ notice: "google-sign-in-failed" });
  if (next !== "/app") loginParams.set("next", next);
  const login = `/login?${loginParams}`;

  const code = params.get("code");
  if (process.env.GOOGLE_AUTH_ENABLED !== "true" || !code) redirect(login);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) redirect(login);

  if (!data.user.user_metadata.terms_accepted_at) {
    const { error: consentError } = await supabase.auth.updateUser({
      data: { terms_version: LEGAL_VERSION, terms_accepted_at: new Date().toISOString() },
    });
    if (consentError) {
      await supabase.auth.signOut({ scope: "local" });
      redirect(login);
    }
  }

  redirect(next);
}
