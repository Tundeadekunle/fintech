import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, getSignedCookie } from "@/lib/session";
import { MFA_CHALLENGE_COOKIE } from "@/lib/auth-cookies";
import { AuthScreen, type MfaUserPreview } from "@/components/auth/AuthScreen";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_denied: "OAuth sign-in was cancelled or denied.",
  oauth_state: "OAuth security state verification failed. Please try again.",
  oauth_exchange: "Unable to verify OAuth authorization code.",
  oauth_provider: "Unsupported OAuth provider selected.",
};

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  const params = await searchParams;
  const errorKey = typeof params.error === "string" ? params.error : "";
  const initialError = OAUTH_ERROR_MESSAGES[errorKey] ?? null;

  let initialMfaUser: MfaUserPreview | null = null;
  if (params.mfa === "1") {
    const challenge = await getSignedCookie<{
      userId: string;
      name: string;
      email: string;
      initials: string;
    }>(MFA_CHALLENGE_COOKIE, "mfa_challenge");
    if (challenge) {
      initialMfaUser = {
        name: challenge.name,
        email: challenge.email,
        initials: challenge.initials,
      };
    }
  }

  return (
    <AuthScreen
      initialError={initialError}
      initialMfaUser={initialMfaUser}
    />
  );
}

function LoginSkeleton() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 animate-pulse" />
        <p className="text-xs font-mono text-ink-muted">
          Loading Aurelia secure sign-in...
        </p>
      </div>
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}
