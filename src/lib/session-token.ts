import type { AuthUser, SessionPayload } from "@/types/auth";

export const SESSION_COOKIE_NAME = "aurelia_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

const DEFAULT_DEV_SECRET = "aurelia-private-treasury-dev-session-secret-v1";

function getSecret(): string {
  return process.env.SESSION_SECRET || DEFAULT_DEV_SECRET;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signPayload(payloadObj: unknown): Promise<string> {
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const encodedPayload = toBase64Url(payloadBytes);

  const key = await getHmacKey(getSecret());
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload)
  );
  const encodedSig = toBase64Url(new Uint8Array(signatureBuffer));
  return `${encodedPayload}.${encodedSig}`;
}

async function verifySignedPayload<T>(
  token: string | undefined | null
): Promise<T | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  try {
    const key = await getHmacKey(getSecret());
    const signatureBytes = fromBase64Url(encodedSig);
    const sigBuffer = signatureBytes.buffer.slice(
      signatureBytes.byteOffset,
      signatureBytes.byteOffset + signatureBytes.byteLength
    ) as ArrayBuffer;
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encodedPayload)
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(fromBase64Url(encodedPayload));
    return JSON.parse(payloadJson) as T;
  } catch {
    return null;
  }
}

export async function createSessionToken(
  user: AuthUser,
  options?: { expiresInSeconds?: number; nowMs?: number }
): Promise<string> {
  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  const exp = nowSec + (options?.expiresInSeconds ?? SESSION_DURATION_SECONDS);
  const payload: SessionPayload = {
    user,
    iat: nowSec,
    exp,
  };
  return signPayload(payload);
}

export async function verifySessionToken(
  token: string | undefined | null,
  options?: { nowMs?: number }
): Promise<SessionPayload | null> {
  const parsed = await verifySignedPayload<SessionPayload>(token);
  if (
    !parsed ||
    typeof parsed.exp !== "number" ||
    !parsed.user ||
    typeof parsed.user.id !== "string" ||
    typeof parsed.user.email !== "string" ||
    typeof parsed.user.name !== "string"
  ) {
    return null;
  }

  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  if (parsed.exp <= nowSec) {
    return null;
  }

  return parsed;
}

interface EphemeralEnvelope<T> {
  purpose: string;
  data: T;
  iat: number;
  exp: number;
}

export async function signEphemeralToken<T>(
  purpose: string,
  data: T,
  expiresInSeconds = 300,
  nowMs?: number
): Promise<string> {
  const nowSec = Math.floor((nowMs ?? Date.now()) / 1000);
  const envelope: EphemeralEnvelope<T> = {
    purpose,
    data,
    iat: nowSec,
    exp: nowSec + expiresInSeconds,
  };
  return signPayload(envelope);
}

export async function verifyEphemeralToken<T>(
  token: string | undefined | null,
  expectedPurpose: string,
  nowMs?: number
): Promise<T | null> {
  const parsed = await verifySignedPayload<EphemeralEnvelope<T>>(token);
  if (!parsed || parsed.purpose !== expectedPurpose || typeof parsed.exp !== "number") {
    return null;
  }
  const nowSec = Math.floor((nowMs ?? Date.now()) / 1000);
  if (parsed.exp <= nowSec) {
    return null;
  }
  return parsed.data;
}
