import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isOAuthProvider } from "@/lib/oauth";
import { OAuthConsentScreen } from "@/components/auth/OAuthConsentScreen";

async function OAuthConsentGate({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const provider = typeof params.provider === "string" ? params.provider : "";
  const state = typeof params.state === "string" ? params.state : "";
  const codeChallenge =
    typeof params.code_challenge === "string" ? params.code_challenge : "";
  const redirectUri =
    typeof params.redirect_uri === "string" ? params.redirect_uri : "";

  if (!isOAuthProvider(provider) || !state || !codeChallenge || !redirectUri) {
    redirect("/login?error=oauth_state");
  }

  return (
    <OAuthConsentScreen
      provider={provider}
      state={state}
      codeChallenge={codeChallenge}
      redirectUri={redirectUri}
    />
  );
}

export default function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas text-ink flex items-center justify-center text-xs font-mono text-ink-muted">
          Preparing OAuth consent...
        </div>
      }
    >
      <OAuthConsentGate searchParams={searchParams} />
    </Suspense>
  );
}
