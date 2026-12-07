import { NextField } from "@/components/auth/next-link";
import { LegalLink } from "@/components/legal/legal-dialog";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth/google";

export function GoogleSignIn() {
  if (process.env.GOOGLE_AUTH_ENABLED !== "true") return null;

  return (
    <form action={signInWithGoogle} className="grid gap-2 border-t pt-5">
      <NextField />
      <Button type="submit" size="lg" variant="outline" className="w-full">
        Continue with Google
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        By continuing, you agree to Kalupi’s <LegalLink doc="terms">Terms and Conditions</LegalLink> and{" "}
        <LegalLink doc="privacy">Privacy Policy</LegalLink>.
      </p>
    </form>
  );
}
