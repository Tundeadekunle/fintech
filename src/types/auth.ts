export type OAuthProvider = "google" | "github";

export type AuthMethod =
  | "password"
  | "password+2fa"
  | "passkey"
  | "oauth:google"
  | "oauth:github";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  tier: string;
  accountSuffix: string;
  authMethod?: AuthMethod;
}

export interface SessionPayload {
  user: AuthUser;
  iat: number;
  exp: number;
}

export interface PasskeyPublicSummary {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt?: string;
  transports?: string[];
}

export interface SecurityOverview {
  user: AuthUser;
  totpEnabled: boolean;
  backupCodesRemaining: number;
  passkeys: PasskeyPublicSummary[];
  oauthProviders: OAuthProvider[];
}
