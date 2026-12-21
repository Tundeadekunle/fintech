import { createHash, createPublicKey, randomBytes, verify } from "crypto";

export interface StoredPasskey {
  id: string; // base64url credential ID
  name: string;
  publicKeySpki: string; // base64url DER SPKI public key
  algorithm: number; // COSE alg (-7 ES256, -257 RS256)
  counter: number;
  createdAt: string;
  lastUsedAt?: string;
  transports?: string[];
}

export function toBase64Url(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function fromBase64Url(str: string): Buffer {
  const padded =
    str.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (str.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

export function generateWebAuthnChallenge(): string {
  return toBase64Url(randomBytes(32));
}

export function deriveRpId(originOrHost: string): string {
  try {
    const url = originOrHost.includes("://")
      ? new URL(originOrHost)
      : new URL(`http://${originOrHost}`);
    return url.hostname;
  } catch {
    return "localhost";
  }
}

export function parseAuthenticatorData(authData: Buffer): {
  rpIdHash: Buffer;
  flags: number;
  userPresent: boolean;
  userVerified: boolean;
  signCount: number;
} {
  if (authData.length < 37) {
    throw new Error("Invalid authenticatorData length");
  }
  const rpIdHash = authData.subarray(0, 32);
  const flags = authData[32];
  const signCount = authData.readUInt32BE(33);
  return {
    rpIdHash,
    flags,
    userPresent: (flags & 0x01) !== 0,
    userVerified: (flags & 0x04) !== 0,
    signCount,
  };
}

export function verifyClientData(params: {
  clientDataJSON: string; // base64url
  expectedType: "webauthn.create" | "webauthn.get";
  expectedChallenge: string;
  expectedOrigin: string;
}): { ok: true; clientDataHash: Buffer } | { ok: false; error: string } {
  try {
    const raw = fromBase64Url(params.clientDataJSON);
    const parsed = JSON.parse(raw.toString("utf8")) as {
      type?: string;
      challenge?: string;
      origin?: string;
    };

    if (parsed.type !== params.expectedType) {
      return { ok: false, error: "WebAuthn clientData type mismatch." };
    }
    if (parsed.challenge !== params.expectedChallenge) {
      return { ok: false, error: "WebAuthn challenge mismatch." };
    }

    // Compare hostname/port allowing localhost vs 127.0.0.1 normalization only if exact match fails
    const actualOrigin = parsed.origin || "";
    if (actualOrigin !== params.expectedOrigin) {
      return {
        ok: false,
        error: `Origin mismatch (expected ${params.expectedOrigin}).`,
      };
    }

    const clientDataHash = createHash("sha256").update(raw).digest();
    return { ok: true, clientDataHash };
  } catch {
    return { ok: false, error: "Malformed WebAuthn clientDataJSON." };
  }
}

export function verifyRegistrationResponse(params: {
  credentialId: string;
  clientDataJSON: string;
  authenticatorData: string;
  publicKeySpki: string;
  algorithm: number;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): { ok: true; signCount: number } | { ok: false; error: string } {
  if (!params.credentialId || !params.publicKeySpki) {
    return { ok: false, error: "Missing passkey credential material." };
  }

  const clientCheck = verifyClientData({
    clientDataJSON: params.clientDataJSON,
    expectedType: "webauthn.create",
    expectedChallenge: params.expectedChallenge,
    expectedOrigin: params.expectedOrigin,
  });
  if (!clientCheck.ok) return clientCheck;

  try {
    const authBuf = fromBase64Url(params.authenticatorData);
    const parsedAuth = parseAuthenticatorData(authBuf);

    const expectedRpHash = createHash("sha256")
      .update(params.expectedRpId)
      .digest();
    if (!parsedAuth.rpIdHash.equals(expectedRpHash)) {
      return { ok: false, error: "Passkey RP ID hash mismatch." };
    }
    if (!parsedAuth.userPresent) {
      return { ok: false, error: "Passkey user presence flag not set." };
    }

    // Validate the SPKI public key is well-formed
    const spkiBuf = fromBase64Url(params.publicKeySpki);
    createPublicKey({ key: spkiBuf, format: "der", type: "spki" });

    return { ok: true, signCount: parsedAuth.signCount };
  } catch {
    return { ok: false, error: "Invalid WebAuthn registration payload." };
  }
}

export function verifyAssertionResponse(params: {
  storedPasskey: StoredPasskey;
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): { ok: true; newCounter: number } | { ok: false; error: string } {
  const clientCheck = verifyClientData({
    clientDataJSON: params.clientDataJSON,
    expectedType: "webauthn.get",
    expectedChallenge: params.expectedChallenge,
    expectedOrigin: params.expectedOrigin,
  });
  if (!clientCheck.ok) return clientCheck;

  try {
    const authBuf = fromBase64Url(params.authenticatorData);
    const parsedAuth = parseAuthenticatorData(authBuf);

    const expectedRpHash = createHash("sha256")
      .update(params.expectedRpId)
      .digest();
    if (!parsedAuth.rpIdHash.equals(expectedRpHash)) {
      return { ok: false, error: "Passkey RP ID hash mismatch." };
    }
    if (!parsedAuth.userPresent) {
      return { ok: false, error: "Passkey user presence flag not set." };
    }
    if (
      params.storedPasskey.counter > 0 &&
      parsedAuth.signCount > 0 &&
      parsedAuth.signCount <= params.storedPasskey.counter
    ) {
      return { ok: false, error: "Passkey counter anomaly detected." };
    }

    const signedData = Buffer.concat([authBuf, clientCheck.clientDataHash]);
    const sigBuf = fromBase64Url(params.signature);
    const spkiBuf = fromBase64Url(params.storedPasskey.publicKeySpki);
    const publicKey = createPublicKey({
      key: spkiBuf,
      format: "der",
      type: "spki",
    });

    const isValid = verify("sha256", signedData, publicKey, sigBuf);
    if (!isValid) {
      return { ok: false, error: "Passkey cryptographic signature invalid." };
    }

    return { ok: true, newCounter: parsedAuth.signCount };
  } catch {
    return { ok: false, error: "Unable to verify passkey assertion." };
  }
}
