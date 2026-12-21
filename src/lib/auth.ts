import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type {
  AuthMethod,
  AuthUser,
  OAuthProvider,
  SecurityOverview,
} from "@/types/auth";
import type { StoredPasskey } from "@/lib/passkeys";
import {
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpSecret,
  normalizeBackupCode,
  verifyTotpCode,
} from "@/lib/totp";

interface StoredUser extends AuthUser {
  passwordHash: string | null;
  totpEnabled: boolean;
  totpSecret?: string;
  pendingTotpSecret?: string;
  backupCodeHashes: string[];
  passkeys: StoredPasskey[];
  oauthProviders: OAuthProvider[];
}

export interface AuthResult {
  ok: true;
  user: AuthUser;
  mfaRequired?: boolean;
}

export interface AuthError {
  ok: false;
  error: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string>>;
}

export type AuthOutcome = AuthResult | AuthError;

function hashPassword(password: string, salt?: string): string {
  const resolvedSalt = salt ?? randomBytes(16).toString("hex");
  const derived = scryptSync(password, resolvedSalt, 64).toString("hex");
  return `${resolvedSalt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash) return false;
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derivedBuf = scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (derivedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(derivedBuf, expectedBuf);
}

function hashBackupCode(code: string): string {
  return createHash("sha256")
    .update(normalizeBackupCode(code))
    .digest("hex");
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "AU";
}

function createSeedUsers(): Map<string, StoredUser> {
  const map = new Map<string, StoredUser>();
  const seeded: Array<
    AuthUser & { password: string; salt: string; oauthProviders: OAuthProvider[] }
  > = [
    {
      id: "usr-elena",
      name: "Elena Vance",
      email: "elena.vance@aurelia.finance",
      initials: "EV",
      tier: "Private Client",
      accountSuffix: "8842",
      password: "Aurelia2026!",
      salt: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
      oauthProviders: ["google"],
    },
    {
      id: "usr-marcus",
      name: "Marcus Sterling",
      email: "marcus.sterling@aurelia.finance",
      initials: "MS",
      tier: "Institutional Pro",
      accountSuffix: "4419",
      password: "Aurelia2026!",
      salt: "90f8e7d6c5b4a39281706f5e4d3c2b1a",
      oauthProviders: ["github"],
    },
  ];

  for (const item of seeded) {
    map.set(item.email.toLowerCase(), {
      id: item.id,
      name: item.name,
      email: item.email.toLowerCase(),
      initials: item.initials,
      tier: item.tier,
      accountSuffix: item.accountSuffix,
      passwordHash: hashPassword(item.password, item.salt),
      totpEnabled: false,
      backupCodeHashes: [],
      passkeys: [],
      oauthProviders: [...item.oauthProviders],
    });
  }

  return map;
}

declare global {
  var __aureliaUserStore: Map<string, StoredUser> | undefined;
}

function getUserStore(): Map<string, StoredUser> {
  if (!globalThis.__aureliaUserStore) {
    globalThis.__aureliaUserStore = createSeedUsers();
  }
  return globalThis.__aureliaUserStore;
}

export function resetUserStoreForTests(): void {
  globalThis.__aureliaUserStore = createSeedUsers();
}

function toPublicUser(stored: StoredUser, authMethod?: AuthMethod): AuthUser {
  return {
    id: stored.id,
    name: stored.name,
    email: stored.email,
    initials: stored.initials,
    tier: stored.tier,
    accountSuffix: stored.accountSuffix,
    ...(authMethod ? { authMethod } : {}),
  };
}

function findStoredUserById(userId: string): StoredUser | undefined {
  for (const user of getUserStore().values()) {
    if (user.id === userId) return user;
  }
  return undefined;
}

export function ensureStoredUser(sessionUser: AuthUser): StoredUser {
  const store = getUserStore();
  const byId = findStoredUserById(sessionUser.id);
  if (byId) return byId;
  const byEmail = store.get(sessionUser.email.toLowerCase());
  if (byEmail) return byEmail;

  const restored: StoredUser = {
    id: sessionUser.id,
    name: sessionUser.name,
    email: sessionUser.email.toLowerCase(),
    initials: sessionUser.initials,
    tier: sessionUser.tier,
    accountSuffix: sessionUser.accountSuffix,
    passwordHash: null,
    totpEnabled: false,
    backupCodeHashes: [],
    passkeys: [],
    oauthProviders: [],
  };
  store.set(restored.email, restored);
  return restored;
}

export function findUserById(userId: string): AuthUser | null {
  const found = findStoredUserById(userId);
  return found ? toPublicUser(found) : null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function authenticateUser(params: {
  email: string;
  password: string;
}): AuthOutcome {
  const email = (params.email || "").trim().toLowerCase();
  const password = params.password || "";

  const fieldErrors: AuthError["fieldErrors"] = {};
  if (!email || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  if (!password) {
    fieldErrors.password = "Enter your password.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Please check your sign-in details.",
      fieldErrors,
    };
  }

  const store = getUserStore();
  const found = store.get(email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return {
      ok: false,
      error: "Invalid email or password. Try the demo credentials below.",
    };
  }

  return {
    ok: true,
    user: toPublicUser(found, found.totpEnabled ? "password+2fa" : "password"),
    mfaRequired: found.totpEnabled,
  };
}

export function registerUser(params: {
  name: string;
  email: string;
  password: string;
}): AuthOutcome {
  const name = (params.name || "").trim();
  const email = (params.email || "").trim().toLowerCase();
  const password = params.password || "";

  const fieldErrors: AuthError["fieldErrors"] = {};
  if (name.length < 2) {
    fieldErrors.name = "Full name must be at least 2 characters.";
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  if (password.length < 8) {
    fieldErrors.password = "Password must be at least 8 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors,
    };
  }

  const store = getUserStore();
  if (store.has(email)) {
    return {
      ok: false,
      error: "An Aurelia account with this email already exists.",
      fieldErrors: { email: "This email is already registered." },
    };
  }

  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const created: StoredUser = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    email,
    initials: computeInitials(name),
    tier: "Private Client",
    accountSuffix: suffix,
    passwordHash: hashPassword(password),
    totpEnabled: false,
    backupCodeHashes: [],
    passkeys: [],
    oauthProviders: [],
  };

  store.set(email, created);
  return { ok: true, user: toPublicUser(created, "password") };
}

// --- 2FA (TOTP) Management ---

export function beginTotpSetup(sessionUser: AuthUser): {
  secret: string;
  otpauthUri: string;
} {
  const user = ensureStoredUser(sessionUser);
  const secret = generateTotpSecret();
  user.pendingTotpSecret = secret;
  const otpauthUri = buildOtpAuthUri({
    email: user.email,
    secret,
    issuer: "Aurelia",
  });
  return { secret, otpauthUri };
}

export function confirmTotpEnable(
  sessionUser: AuthUser,
  code: string,
  timeMs?: number
): { ok: true; backupCodes: string[] } | { ok: false; error: string } {
  const user = ensureStoredUser(sessionUser);
  if (!user.pendingTotpSecret) {
    return { ok: false, error: "Start 2FA setup before verifying a code." };
  }

  if (!verifyTotpCode(user.pendingTotpSecret, code, { timeMs })) {
    return {
      ok: false,
      error: "Invalid 6-digit authenticator code. Please try again.",
    };
  }

  const backupCodes = generateBackupCodes(8);
  user.totpSecret = user.pendingTotpSecret;
  user.pendingTotpSecret = undefined;
  user.totpEnabled = true;
  user.backupCodeHashes = backupCodes.map(hashBackupCode);

  return { ok: true, backupCodes };
}

export function verifyUserMfaCode(
  userId: string,
  code: string,
  timeMs?: number
): { ok: true; user: AuthUser; usedBackupCode: boolean } | { ok: false; error: string } {
  const user = findStoredUserById(userId);
  if (!user || !user.totpEnabled || !user.totpSecret) {
    return { ok: false, error: "Two-factor authentication is not active." };
  }

  if (verifyTotpCode(user.totpSecret, code, { timeMs })) {
    return {
      ok: true,
      user: toPublicUser(user, "password+2fa"),
      usedBackupCode: false,
    };
  }

  // Check single-use backup recovery codes
  const normalizedHash = hashBackupCode(code);
  const idx = user.backupCodeHashes.indexOf(normalizedHash);
  if (idx !== -1) {
    user.backupCodeHashes.splice(idx, 1);
    return {
      ok: true,
      user: toPublicUser(user, "password+2fa"),
      usedBackupCode: true,
    };
  }

  return {
    ok: false,
    error: "Invalid authenticator or recovery code.",
  };
}

export function disableUserTotp(
  sessionUser: AuthUser,
  verificationInput: string,
  timeMs?: number
): { ok: true } | { ok: false; error: string } {
  const user = ensureStoredUser(sessionUser);
  if (!user.totpEnabled || !user.totpSecret) {
    return { ok: false, error: "Two-factor authentication is already disabled." };
  }

  const matchesTotp = verifyTotpCode(user.totpSecret, verificationInput, { timeMs });
  const matchesPassword = verifyPassword(verificationInput, user.passwordHash);
  const backupIdx = user.backupCodeHashes.indexOf(
    hashBackupCode(verificationInput)
  );

  if (!matchesTotp && !matchesPassword && backupIdx === -1) {
    return {
      ok: false,
      error: "Enter a valid 6-digit TOTP code or your account password to disable 2FA.",
    };
  }

  user.totpEnabled = false;
  user.totpSecret = undefined;
  user.pendingTotpSecret = undefined;
  user.backupCodeHashes = [];
  return { ok: true };
}

// --- WebAuthn Passkey Management ---

export function addUserPasskey(
  sessionUser: AuthUser,
  passkey: StoredPasskey
): { ok: true } | { ok: false; error: string } {
  const user = ensureStoredUser(sessionUser);
  if (user.passkeys.some((p) => p.id === passkey.id)) {
    return { ok: false, error: "This passkey is already registered." };
  }
  user.passkeys.unshift(passkey);
  return { ok: true };
}

export function removeUserPasskey(
  sessionUser: AuthUser,
  passkeyId: string
): boolean {
  const user = ensureStoredUser(sessionUser);
  const before = user.passkeys.length;
  user.passkeys = user.passkeys.filter((p) => p.id !== passkeyId);
  return user.passkeys.length < before;
}

export function findPasskeyOwner(credentialId: string): {
  user: StoredUser;
  passkey: StoredPasskey;
} | null {
  for (const user of getUserStore().values()) {
    const passkey = user.passkeys.find((p) => p.id === credentialId);
    if (passkey) return { user, passkey };
  }
  return null;
}

export function recordPasskeyAuthentication(
  credentialId: string,
  newCounter: number
): AuthUser | null {
  const match = findPasskeyOwner(credentialId);
  if (!match) return null;
  match.passkey.counter = newCounter;
  match.passkey.lastUsedAt = new Date().toISOString();
  return toPublicUser(match.user, "passkey");
}

export function getAllowedPasskeysForEmail(email?: string): StoredPasskey[] {
  const store = getUserStore();
  if (email && email.trim()) {
    const found = store.get(email.trim().toLowerCase());
    return found ? found.passkeys : [];
  }
  const all: StoredPasskey[] = [];
  for (const user of store.values()) {
    all.push(...user.passkeys);
  }
  return all;
}

// --- OAuth Management ---

export function authenticateOrProvisionOAuthUser(params: {
  provider: OAuthProvider;
  email: string;
  name: string;
}): { user: AuthUser; mfaRequired: boolean } {
  const store = getUserStore();
  const normalizedEmail = params.email.trim().toLowerCase();
  const authMethod: AuthMethod = `oauth:${params.provider}`;

  const existing = store.get(normalizedEmail);
  if (existing) {
    if (!existing.oauthProviders.includes(params.provider)) {
      existing.oauthProviders.push(params.provider);
    }
    return {
      user: toPublicUser(existing, authMethod),
      mfaRequired: existing.totpEnabled,
    };
  }

  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const created: StoredUser = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || normalizedEmail.split("@")[0],
    email: normalizedEmail,
    initials: computeInitials(params.name || normalizedEmail),
    tier: "Private Client",
    accountSuffix: suffix,
    passwordHash: null,
    totpEnabled: false,
    backupCodeHashes: [],
    passkeys: [],
    oauthProviders: [params.provider],
  };

  store.set(normalizedEmail, created);
  return { user: toPublicUser(created, authMethod), mfaRequired: false };
}

export function linkOAuthProvider(
  sessionUser: AuthUser,
  provider: OAuthProvider
): void {
  const user = ensureStoredUser(sessionUser);
  if (!user.oauthProviders.includes(provider)) {
    user.oauthProviders.push(provider);
  }
}

export function unlinkOAuthProvider(
  sessionUser: AuthUser,
  provider: OAuthProvider
): { ok: true } | { ok: false; error: string } {
  const user = ensureStoredUser(sessionUser);
  const remaining = user.oauthProviders.filter((p) => p !== provider);
  if (!user.passwordHash && remaining.length === 0 && user.passkeys.length === 0) {
    return {
      ok: false,
      error: "Cannot unlink your only sign-in method. Register a passkey first.",
    };
  }
  user.oauthProviders = remaining;
  return { ok: true };
}

export function getSecurityOverview(sessionUser: AuthUser): SecurityOverview {
  const user = ensureStoredUser(sessionUser);
  return {
    user: {
      ...toPublicUser(user),
      authMethod: sessionUser.authMethod ?? "password",
    },
    totpEnabled: user.totpEnabled,
    backupCodesRemaining: user.backupCodeHashes.length,
    passkeys: user.passkeys.map((p) => ({
      id: p.id,
      name: p.name,
      createdAt: p.createdAt,
      lastUsedAt: p.lastUsedAt,
      transports: p.transports,
    })),
    oauthProviders: [...user.oauthProviders],
  };
}

export const DEMO_ACCOUNTS = [
  {
    name: "Elena Vance",
    email: "elena.vance@aurelia.finance",
    password: "Aurelia2026!",
    tier: "Private Client",
  },
  {
    name: "Marcus Sterling",
    email: "marcus.sterling@aurelia.finance",
    password: "Aurelia2026!",
    tier: "Institutional Pro",
  },
] as const;
