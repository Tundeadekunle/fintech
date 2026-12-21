import { NextResponse } from "next/server";
import {
  createSession,
  deleteSignedCookie,
  getCurrentUser,
  getSignedCookie,
  setSignedCookie,
} from "@/lib/session";
import { MFA_CHALLENGE_COOKIE, OAUTH_STATE_COOKIE } from "@/lib/auth-cookies";
import {
  authenticateOrProvisionOAuthUser,
  linkOAuthProvider,
} from "@/lib/auth";
import {
  exchangeAuthorizationCode,
  isOAuthProvider,
  type OAuthStatePayload,
} from "@/lib/oauth";

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const url = new URL(request.url);
  const origin = url.origin;

  if (!isOAuthProvider(provider)) {
    return NextResponse.redirect(`${origin}/login?error=oauth_provider`);
  }

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    await deleteSignedCookie(OAUTH_STATE_COOKIE);
    return NextResponse.redirect(`${origin}/login?error=oauth_denied`);
  }

  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");

  const storedState = await getSignedCookie<OAuthStatePayload>(
    OAUTH_STATE_COOKIE,
    "oauth_state"
  );
  await deleteSignedCookie(OAUTH_STATE_COOKIE);

  if (
    !storedState ||
    !code ||
    !returnedState ||
    storedState.provider !== provider ||
    storedState.state !== returnedState
  ) {
    return NextResponse.redirect(`${origin}/login?error=oauth_state`);
  }

  const exchanged = await exchangeAuthorizationCode({
    provider,
    code,
    codeVerifier: storedState.codeVerifier,
    origin,
  });

  if (!exchanged.ok) {
    return NextResponse.redirect(`${origin}/login?error=oauth_exchange`);
  }

  // Link mode: attach provider to currently authenticated account
  if (storedState.mode === "link") {
    const currentUser = await getCurrentUser();
    if (currentUser && currentUser.id === storedState.linkUserId) {
      linkOAuthProvider(currentUser, provider);
      return NextResponse.redirect(`${origin}/?tab=security&linked=${provider}`);
    }
  }

  const { user, mfaRequired } = authenticateOrProvisionOAuthUser(
    exchanged.profile
  );

  if (mfaRequired) {
    await setSignedCookie(
      MFA_CHALLENGE_COOKIE,
      "mfa_challenge",
      {
        userId: user.id,
        name: user.name,
        email: user.email,
        initials: user.initials,
      },
      300
    );
    return NextResponse.redirect(`${origin}/login?mfa=1`);
  }

  await createSession(user);
  return NextResponse.redirect(`${origin}/`);
}
