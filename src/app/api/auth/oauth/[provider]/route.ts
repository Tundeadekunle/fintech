import { NextResponse } from "next/server";
import { getCurrentUser, setSignedCookie } from "@/lib/session";
import { OAUTH_STATE_COOKIE } from "@/lib/auth-cookies";
import {
  buildAuthorizationRedirectUrl,
  generateOAuthState,
  generatePkcePair,
  isOAuthProvider,
  type OAuthStatePayload,
} from "@/lib/oauth";

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isOAuthProvider(provider)) {
    return NextResponse.json(
      { error: "Unsupported OAuth provider." },
      { status: 400 }
    );
  }

  const url = new URL(request.url);
  const modeParam = url.searchParams.get("mode");
  const currentUser = await getCurrentUser();
  const mode: "signin" | "link" =
    modeParam === "link" && currentUser ? "link" : "signin";

  const state = generateOAuthState();
  const { codeVerifier, codeChallenge } = generatePkcePair();

  const statePayload: OAuthStatePayload = {
    provider,
    state,
    codeVerifier,
    mode,
    linkUserId: mode === "link" ? currentUser?.id : undefined,
  };

  await setSignedCookie(OAUTH_STATE_COOKIE, "oauth_state", statePayload, 300);

  const redirectUrl = buildAuthorizationRedirectUrl({
    provider,
    origin: url.origin,
    state,
    codeChallenge,
  });

  return NextResponse.redirect(redirectUrl);
}
