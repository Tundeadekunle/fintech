import { createHash, randomBytes } from "crypto";
import type { OAuthProvider } from "@/types/auth";
import { signEphemeralToken, verifyEphemeralToken } from "@/lib/session-token";

export const OAUTH_STATE_COOKIE = "aurelia_oauth_state";

export interface OAuthStatePayload {
  provider: OAuthProvider;
  state: string;
  codeVerifier: string;
  mode: "signin" | "link";
  linkUserId?: string;
}

export interface SandboxAuthCodePayload {
  provider: OAuthProvider;
  codeChallenge: string;
  email: string;
  name: string;
}

export interface OAuthProfile {
  provider: OAuthProvider;
  email: string;
  name: string;
}

export const OAUTH_PROVIDERS: Record<
  OAuthProvider,
  {
    id: OAuthProvider;
    label: string;
    authUrl: string;
    tokenUrl: string;
    userInfoUrl: string;
    scope: string;
  }
> = {
  google: {
    id: "google",
    label: "Google",
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://www.googleapis.com/oauth2/v3/userinfo",
    scope: "openid email profile",
  },
  github: {
    id: "github",
    label: "GitHub",
    authUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    userInfoUrl: "https://api.github.com/user",
    scope: "read:user user:email",
  },
};

export const SANDBOX_OAUTH_IDENTITIES: Record<
  OAuthProvider,
  Array<{ name: string; email: string; subtitle: string; initials: string }>
> = {
  google: [
    {
      name: "Elena Vance",
      email: "elena.vance@aurelia.finance",
      subtitle: "Google Workspace • Existing Private Client",
      initials: "EV",
    },
    {
      name: "Alex Rivera",
      email: "alex.rivera@gmail.com",
      subtitle: "Personal Google Account • New Treasury Profile",
      initials: "AR",
    },
  ],
  github: [
    {
      name: "Marcus Sterling",
      email: "marcus.sterling@aurelia.finance",
      subtitle: "@msterling • Existing Institutional Pro",
      initials: "MS",
    },
    {
      name: "Priya Nair",
      email: "priya.nair@github.dev",
      subtitle: "@priyanair • New Treasury Profile",
      initials: "PN",
    },
  ],
};

export function isOAuthProvider(value: string): value is OAuthProvider {
  return value === "google" || value === "github";
}

export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
} {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function verifyPkceChallenge(
  codeVerifier: string,
  expectedChallenge: string
): boolean {
  const actual = createHash("sha256").update(codeVerifier).digest("base64url");
  return actual === expectedChallenge;
}

export function generateOAuthState(): string {
  return randomBytes(24).toString("base64url");
}

export function getExternalOAuthCredentials(provider: OAuthProvider): {
  clientId: string;
  clientSecret: string;
} | null {
  if (provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (clientId && clientSecret) return { clientId, clientSecret };
    return null;
  }
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (clientId && clientSecret) return { clientId, clientSecret };
  return null;
}

export function buildAuthorizationRedirectUrl(params: {
  provider: OAuthProvider;
  origin: string;
  state: string;
  codeChallenge: string;
}): string {
  const callbackUrl = `${params.origin}/api/auth/oauth/${params.provider}/callback`;
  const creds = getExternalOAuthCredentials(params.provider);

  if (creds) {
    const cfg = OAUTH_PROVIDERS[params.provider];
    const query = new URLSearchParams({
      client_id: creds.clientId,
      redirect_uri: callbackUrl,
      response_type: "code",
      scope: cfg.scope,
      state: params.state,
      code_challenge: params.codeChallenge,
      code_challenge_method: "S256",
    });
    return `${cfg.authUrl}?${query.toString()}`;
  }

  // Local OAuth 2.0 + PKCE consent sandbox when external provider secrets are not set
  const query = new URLSearchParams({
    provider: params.provider,
    state: params.state,
    code_challenge: params.codeChallenge,
    redirect_uri: callbackUrl,
  });
  return `${params.origin}/oauth/authorize?${query.toString()}`;
}

export async function createSandboxAuthorizationCode(
  payload: SandboxAuthCodePayload
): Promise<string> {
  return signEphemeralToken("oauth_code", payload, 300);
}

export async function exchangeAuthorizationCode(params: {
  provider: OAuthProvider;
  code: string;
  codeVerifier: string;
  origin: string;
}): Promise<{ ok: true; profile: OAuthProfile } | { ok: false; error: string }> {
  const creds = getExternalOAuthCredentials(params.provider);

  if (!creds) {
    const parsed = await verifyEphemeralToken<SandboxAuthCodePayload>(
      params.code,
      "oauth_code"
    );
    if (!parsed || parsed.provider !== params.provider) {
      return { ok: false, error: "Invalid or expired OAuth authorization code." };
    }
    if (!verifyPkceChallenge(params.codeVerifier, parsed.codeChallenge)) {
      return { ok: false, error: "PKCE code_verifier verification failed." };
    }
    return {
      ok: true,
      profile: {
        provider: parsed.provider,
        email: parsed.email,
        name: parsed.name,
      },
    };
  }

  // Real OAuth provider exchange when env credentials are configured
  const cfg = OAUTH_PROVIDERS[params.provider];
  const callbackUrl = `${params.origin}/api/auth/oauth/${params.provider}/callback`;

  try {
    const tokenRes = await fetch(cfg.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        code: params.code,
        code_verifier: params.codeVerifier,
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return { ok: false, error: "OAuth token exchange failed." };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return { ok: false, error: "OAuth provider did not return an access token." };
    }

    const userRes = await fetch(cfg.userInfoUrl, {
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        Accept: "application/json",
      },
    });
    if (!userRes.ok) {
      return { ok: false, error: "Failed to fetch OAuth user profile." };
    }
    const userJson = (await userRes.json()) as {
      email?: string;
      name?: string;
      login?: string;
    };

    let email = userJson.email;
    if (!email && params.provider === "github") {
      const emailsRes = await fetch("https://api.github.com/user/emails", {
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          Accept: "application/json",
        },
      });
      if (emailsRes.ok) {
        const list = (await emailsRes.json()) as Array<{
          email: string;
          primary: boolean;
          verified: boolean;
        }>;
        email = (list.find((e) => e.primary && e.verified) || list[0])?.email;
      }
    }

    if (!email) {
      return { ok: false, error: "OAuth account has no accessible email address." };
    }

    return {
      ok: true,
      profile: {
        provider: params.provider,
        email: email.toLowerCase(),
        name: userJson.name || userJson.login || email.split("@")[0],
      },
    };
  } catch {
    return { ok: false, error: "Network error communicating with OAuth provider." };
  }
}
