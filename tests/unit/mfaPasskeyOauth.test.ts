import { createHash, generateKeyPairSync, sign } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetUserStoreForTests } from "@/lib/auth";
import {
  base32Decode,
  base32Encode,
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";
import {
  toBase64Url,
  verifyAssertionResponse,
  verifyRegistrationResponse,
  type StoredPasskey,
} from "@/lib/passkeys";
import {
  createSandboxAuthorizationCode,
  exchangeAuthorizationCode,
  generatePkcePair,
  verifyPkceChallenge,
} from "@/lib/oauth";

const cookieJar = new Map<string, { value: string; options?: Record<string, unknown> }>();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const entry = cookieJar.get(name);
      return entry ? { name, value: entry.value } : undefined;
    },
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      cookieJar.set(name, { value, options });
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  })),
  headers: vi.fn(async () => new Headers({ "x-forwarded-proto": "http" })),
}));

import { POST as signinPOST } from "@/app/api/auth/signin/route";
import { POST as signoutPOST } from "@/app/api/auth/signout/route";
import { GET as sessionGET } from "@/app/api/auth/session/route";
import { GET as securityGET } from "@/app/api/auth/security/route";
import { POST as totpSetupPOST } from "@/app/api/auth/2fa/setup/route";
import { POST as totpEnablePOST } from "@/app/api/auth/2fa/enable/route";
import { POST as totpVerifyPOST } from "@/app/api/auth/2fa/verify/route";
import { POST as totpDisablePOST } from "@/app/api/auth/2fa/disable/route";
import { POST as pkRegOptionsPOST } from "@/app/api/auth/passkey/register/options/route";
import { POST as pkRegVerifyPOST } from "@/app/api/auth/passkey/register/verify/route";
import { POST as pkAuthOptionsPOST } from "@/app/api/auth/passkey/authenticate/options/route";
import { POST as pkAuthVerifyPOST } from "@/app/api/auth/passkey/authenticate/verify/route";
import { DELETE as pkDeleteDELETE } from "@/app/api/auth/passkey/[id]/route";
import { GET as oauthStartGET } from "@/app/api/auth/oauth/[provider]/route";
import { GET as oauthCallbackGET } from "@/app/api/auth/oauth/[provider]/callback/route";
import { POST as oauthApprovePOST } from "@/app/api/auth/oauth/sandbox/approve/route";
import { POST as oauthUnlinkPOST } from "@/app/api/auth/oauth/[provider]/unlink/route";

function makeAuthData(rpId: string, flags: number, signCount: number): Buffer {
  const rpHash = createHash("sha256").update(rpId).digest();
  const tail = Buffer.alloc(5);
  tail[0] = flags;
  tail.writeUInt32BE(signCount, 1);
  return Buffer.concat([rpHash, tail]);
}

describe("TOTP 2FA (RFC 6238)", () => {
  it("encodes/decodes Base32 and matches RFC 6238 SHA-1 test vector", () => {
    const raw = Buffer.from("12345678901234567890", "ascii");
    const encoded = base32Encode(raw);
    expect(base32Decode(encoded).equals(raw)).toBe(true);
    expect(() => base32Decode("INVALID!@#")).toThrow();

    // RFC 6238 Appendix B: SHA1 secret "12345678901234567890" at T=59s -> 94287082 (6-digit: 287082)
    expect(generateTotpCode(encoded, 59_000)).toBe("287082");
  });

  it("verifies codes within ±1 time step and rejects distant or malformed codes", () => {
    const secret = generateTotpSecret();
    const now = 1_750_000_000_000;
    const current = generateTotpCode(secret, now);
    const previous = generateTotpCode(secret, now - 30_000);
    const old = generateTotpCode(secret, now - 120_000);

    expect(verifyTotpCode(secret, current, { timeMs: now })).toBe(true);
    expect(verifyTotpCode(secret, previous, { timeMs: now })).toBe(true);
    expect(verifyTotpCode(secret, old, { timeMs: now })).toBe(false);
    expect(verifyTotpCode(secret, "abcdef", { timeMs: now })).toBe(false);

    const uri = buildOtpAuthUri({ email: "elena@aurelia.finance", secret });
    expect(uri).toContain("otpauth://totp/Aurelia%3Aelena%40aurelia.finance");
    expect(uri).toContain(`secret=${secret}`);

    const codes = generateBackupCodes(8);
    expect(codes).toHaveLength(8);
    expect(codes[0]).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}$/);
  });
});

describe("WebAuthn Passkey cryptographic verification", () => {
  it("verifies real ECDSA P-256 registration and assertion signatures and rejects tampering/replay", () => {
    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "P-256",
    });
    const spkiDer = publicKey.export({ format: "der", type: "spki" });
    const spkiB64 = toBase64Url(spkiDer);

    const challenge = "test-webauthn-challenge-xyz";
    const origin = "http://localhost:3000";
    const rpId = "localhost";

    const regClientData = toBase64Url(
      Buffer.from(
        JSON.stringify({ type: "webauthn.create", challenge, origin }),
        "utf8"
      )
    );
    const regAuthData = toBase64Url(makeAuthData(rpId, 0x05, 1));

    const regOk = verifyRegistrationResponse({
      credentialId: "cred-1",
      clientDataJSON: regClientData,
      authenticatorData: regAuthData,
      publicKeySpki: spkiB64,
      algorithm: -7,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    expect(regOk).toEqual({ ok: true, signCount: 1 });

    // Reject wrong origin
    expect(
      verifyRegistrationResponse({
        credentialId: "cred-1",
        clientDataJSON: regClientData,
        authenticatorData: regAuthData,
        publicKeySpki: spkiB64,
        algorithm: -7,
        expectedChallenge: challenge,
        expectedOrigin: "https://evil.example.com",
        expectedRpId: rpId,
      }).ok
    ).toBe(false);

    // Build real assertion signature
    const stored: StoredPasskey = {
      id: "cred-1",
      name: "Test Key",
      publicKeySpki: spkiB64,
      algorithm: -7,
      counter: 1,
      createdAt: new Date().toISOString(),
    };

    const authClientRaw = Buffer.from(
      JSON.stringify({ type: "webauthn.get", challenge, origin }),
      "utf8"
    );
    const authDataBuf = makeAuthData(rpId, 0x05, 2);
    const signedBytes = Buffer.concat([
      authDataBuf,
      createHash("sha256").update(authClientRaw).digest(),
    ]);
    const signature = sign("sha256", signedBytes, privateKey);

    const assertOk = verifyAssertionResponse({
      storedPasskey: stored,
      clientDataJSON: toBase64Url(authClientRaw),
      authenticatorData: toBase64Url(authDataBuf),
      signature: toBase64Url(signature),
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    expect(assertOk).toEqual({ ok: true, newCounter: 2 });

    // Reject forged signature
    const badSig = Buffer.from(signature);
    badSig[badSig.length - 1] ^= 0xff;
    expect(
      verifyAssertionResponse({
        storedPasskey: stored,
        clientDataJSON: toBase64Url(authClientRaw),
        authenticatorData: toBase64Url(authDataBuf),
        signature: toBase64Url(badSig),
        expectedChallenge: challenge,
        expectedOrigin: origin,
        expectedRpId: rpId,
      }).ok
    ).toBe(false);

    // Reject counter rollback
    const rollbackAuthData = makeAuthData(rpId, 0x05, 1);
    const rollbackSig = sign(
      "sha256",
      Buffer.concat([
        rollbackAuthData,
        createHash("sha256").update(authClientRaw).digest(),
      ]),
      privateKey
    );
    expect(
      verifyAssertionResponse({
        storedPasskey: stored,
        clientDataJSON: toBase64Url(authClientRaw),
        authenticatorData: toBase64Url(rollbackAuthData),
        signature: toBase64Url(rollbackSig),
        expectedChallenge: challenge,
        expectedOrigin: origin,
        expectedRpId: rpId,
      }).ok
    ).toBe(false);
  });
});

describe("OAuth 2.0 + PKCE utilities", () => {
  it("verifies PKCE S256 code_verifier against code_challenge and exchanges sandbox codes", async () => {
    const { codeVerifier, codeChallenge } = generatePkcePair();
    expect(verifyPkceChallenge(codeVerifier, codeChallenge)).toBe(true);
    expect(verifyPkceChallenge("wrong-verifier", codeChallenge)).toBe(false);

    const code = await createSandboxAuthorizationCode({
      provider: "google",
      codeChallenge,
      email: "alex@example.com",
      name: "Alex Rivera",
    });

    const ok = await exchangeAuthorizationCode({
      provider: "google",
      code,
      codeVerifier,
      origin: "http://localhost:3000",
    });
    expect(ok.ok).toBe(true);

    const badVerifier = await exchangeAuthorizationCode({
      provider: "google",
      code,
      codeVerifier: "invalid-verifier",
      origin: "http://localhost:3000",
    });
    expect(badVerifier.ok).toBe(false);
  });
});

describe("2FA, Passkey, and OAuth API Route lifecycles", () => {
  beforeEach(() => {
    cookieJar.clear();
    resetUserStoreForTests();
  });

  async function signInElena() {
    const res = await signinPOST(
      new Request("http://localhost:3000/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "elena.vance@aurelia.finance",
          password: "Aurelia2026!",
        }),
      })
    );
    expect(res.status).toBe(200);
    return res.json();
  }

  it("completes full 2FA enable, login challenge (TOTP + backup code), and disable lifecycle", async () => {
    await signInElena();

    // Setup 2FA
    const setupRes = await totpSetupPOST();
    expect(setupRes.status).toBe(200);
    const { secret } = (await setupRes.json()) as { secret: string };

    // Enable 2FA with valid TOTP code
    const code = generateTotpCode(secret);
    const enableRes = await totpEnablePOST(
      new Request("http://localhost:3000/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
    );
    expect(enableRes.status).toBe(200);
    const { backupCodes } = (await enableRes.json()) as { backupCodes: string[] };
    expect(backupCodes).toHaveLength(8);

    // Sign out & sign in -> requires MFA challenge
    await signoutPOST();
    const challengeBody = await signInElena();
    expect(challengeBody.mfaRequired).toBe(true);

    // Still unauthenticated before MFA verify
    const beforeVerify = await (await sessionGET()).json();
    expect(beforeVerify.authenticated).toBe(false);

    // Invalid MFA code fails
    const badMfa = await totpVerifyPOST(
      new Request("http://localhost:3000/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "000000" }),
      })
    );
    expect(badMfa.status).toBe(401);

    // Valid TOTP code completes sign-in
    const goodMfa = await totpVerifyPOST(
      new Request("http://localhost:3000/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: generateTotpCode(secret) }),
      })
    );
    expect(goodMfa.status).toBe(200);
    const goodMfaBody = await goodMfa.json();
    expect(goodMfaBody.user.authMethod).toBe("password+2fa");

    // Sign out & verify with a single-use backup code
    await signoutPOST();
    await signInElena();
    const backupRes = await totpVerifyPOST(
      new Request("http://localhost:3000/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: backupCodes[0] }),
      })
    );
    expect(backupRes.status).toBe(200);
    expect((await backupRes.json()).usedBackupCode).toBe(true);

    // Backup code count decremented to 7
    const secBody = await (await securityGET()).json();
    expect(secBody.backupCodesRemaining).toBe(7);

    // Disable 2FA using password
    const disableRes = await totpDisablePOST(
      new Request("http://localhost:3000/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeOrPassword: "Aurelia2026!" }),
      })
    );
    expect(disableRes.status).toBe(200);
    const secAfter = await (await securityGET()).json();
    expect(secAfter.totpEnabled).toBe(false);
  });

  it("completes full WebAuthn Passkey register, passwordless sign-in, and revoke lifecycle", async () => {
    await signInElena();

    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "P-256",
    });
    const spkiB64 = toBase64Url(publicKey.export({ format: "der", type: "spki" }));

    // 1. Get registration options
    const regOptRes = await pkRegOptionsPOST(
      new Request("http://localhost:3000/api/auth/passkey/register/options", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      })
    );
    expect(regOptRes.status).toBe(200);
    const regOpts = (await regOptRes.json()) as {
      challenge: string;
      rp: { id: string };
    };

    // 2. Verify registration
    const regClient = toBase64Url(
      Buffer.from(
        JSON.stringify({
          type: "webauthn.create",
          challenge: regOpts.challenge,
          origin: "http://localhost:3000",
        }),
        "utf8"
      )
    );
    const regAuth = toBase64Url(makeAuthData(regOpts.rp.id, 0x05, 1));
    const regVerifyRes = await pkRegVerifyPOST(
      new Request("http://localhost:3000/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "cred-elena-1",
          name: "Elena YubiKey",
          clientDataJSON: regClient,
          authenticatorData: regAuth,
          publicKey: spkiB64,
          publicKeyAlgorithm: -7,
        }),
      })
    );
    expect(regVerifyRes.status).toBe(201);

    // 3. Sign out & sign in via Passkey
    await signoutPOST();
    const authOptRes = await pkAuthOptionsPOST(
      new Request("http://localhost:3000/api/auth/passkey/authenticate/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({ email: "elena.vance@aurelia.finance" }),
      })
    );
    const authOpts = (await authOptRes.json()) as {
      challenge: string;
      rpId: string;
    };

    const authClientRaw = Buffer.from(
      JSON.stringify({
        type: "webauthn.get",
        challenge: authOpts.challenge,
        origin: "http://localhost:3000",
      }),
      "utf8"
    );
    const authDataBuf = makeAuthData(authOpts.rpId, 0x05, 2);
    const sig = sign(
      "sha256",
      Buffer.concat([
        authDataBuf,
        createHash("sha256").update(authClientRaw).digest(),
      ]),
      privateKey
    );

    const authVerifyRes = await pkAuthVerifyPOST(
      new Request("http://localhost:3000/api/auth/passkey/authenticate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "cred-elena-1",
          clientDataJSON: toBase64Url(authClientRaw),
          authenticatorData: toBase64Url(authDataBuf),
          signature: toBase64Url(sig),
        }),
      })
    );
    expect(authVerifyRes.status).toBe(200);
    const authVerifyBody = await authVerifyRes.json();
    expect(authVerifyBody.user.authMethod).toBe("passkey");

    // 4. Revoke passkey
    const delRes = await pkDeleteDELETE(
      new Request("http://localhost:3000/api/auth/passkey/cred-elena-1", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "cred-elena-1" }) }
    );
    expect(delRes.status).toBe(200);
    const secBody = await (await securityGET()).json();
    expect(secBody.passkeys).toHaveLength(0);
  });

  it("completes full OAuth 2.0 + PKCE authorization, callback, CSRF check, and unlink", async () => {
    const startRes = await oauthStartGET(
      new Request("http://localhost:3000/api/auth/oauth/google"),
      { params: Promise.resolve({ provider: "google" }) }
    );
    expect(startRes.status).toBe(307);
    const consentLocation = new URL(startRes.headers.get("location")!);
    expect(consentLocation.pathname).toBe("/oauth/authorize");
    const state = consentLocation.searchParams.get("state")!;
    const codeChallenge = consentLocation.searchParams.get("code_challenge")!;

    // Approve sandbox consent
    const approveRes = await oauthApprovePOST(
      new Request("http://localhost:3000/api/auth/oauth/sandbox/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          state,
          codeChallenge,
          email: "elena.vance@aurelia.finance",
          name: "Elena Vance",
        }),
      })
    );
    expect(approveRes.status).toBe(200);
    const { redirectUrl } = (await approveRes.json()) as { redirectUrl: string };

    // Execute callback
    const cbRes = await oauthCallbackGET(new Request(redirectUrl), {
      params: Promise.resolve({ provider: "google" }),
    });
    expect(cbRes.status).toBe(307);
    expect(cbRes.headers.get("location")).toBe("http://localhost:3000/");

    const session = await (await sessionGET()).json();
    expect(session.authenticated).toBe(true);
    expect(session.user.authMethod).toBe("oauth:google");

    // Unlink Google (allowed because Elena also has a password)
    const unlinkRes = await oauthUnlinkPOST(
      new Request("http://localhost:3000/api/auth/oauth/google/unlink", {
        method: "POST",
      }),
      { params: Promise.resolve({ provider: "google" }) }
    );
    expect(unlinkRes.status).toBe(200);

    // CSRF mismatch check
    const badCb = await oauthCallbackGET(
      new Request(
        "http://localhost:3000/api/auth/oauth/google/callback?code=fake&state=wrong"
      ),
      { params: Promise.resolve({ provider: "google" }) }
    );
    expect(badCb.headers.get("location")).toBe(
      "http://localhost:3000/login?error=oauth_state"
    );
  });
});
