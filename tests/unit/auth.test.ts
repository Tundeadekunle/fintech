import { beforeEach, describe, expect, it } from "vitest";
import {
  authenticateUser,
  DEMO_ACCOUNTS,
  registerUser,
  resetUserStoreForTests,
} from "@/lib/auth";
import {
  createSessionToken,
  verifySessionToken,
} from "@/lib/session-token";
import type { AuthUser } from "@/types/auth";

const sampleUser: AuthUser = {
  id: "usr-test",
  name: "Elena Vance",
  email: "elena.vance@aurelia.finance",
  initials: "EV",
  tier: "Private Client",
  accountSuffix: "8842",
};

describe("session-token HMAC signing & verification", () => {
  it("creates and verifies a valid session token", async () => {
    const token = await createSessionToken(sampleUser);
    expect(token.split(".")).toHaveLength(2);

    const session = await verifySessionToken(token);
    expect(session).not.toBeNull();
    expect(session?.user).toEqual(sampleUser);
    expect(session!.exp).toBeGreaterThan(session!.iat);
  });

  it("rejects missing, malformed, or tampered tokens", async () => {
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken("")).toBeNull();
    expect(await verifySessionToken("not-a-valid-token")).toBeNull();
    expect(await verifySessionToken("a.b.c")).toBeNull();

    const token = await createSessionToken(sampleUser);
    const [payload, sig] = token.split(".");

    // Tamper signature
    const badSig = sig.slice(0, -2) + (sig.endsWith("AA") ? "BB" : "AA");
    expect(await verifySessionToken(`${payload}.${badSig}`)).toBeNull();

    // Tamper payload
    const forgedPayload = btoa(
      JSON.stringify({
        user: { ...sampleUser, email: "attacker@evil.com" },
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
    expect(await verifySessionToken(`${forgedPayload}.${sig}`)).toBeNull();
  });

  it("rejects expired session tokens", async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken(sampleUser, {
      nowMs: now,
      expiresInSeconds: 60,
    });

    expect(await verifySessionToken(token, { nowMs: now + 30_000 })).not.toBeNull();
    expect(await verifySessionToken(token, { nowMs: now + 61_000 })).toBeNull();
  });
});

describe("authenticateUser and registerUser", () => {
  beforeEach(() => {
    resetUserStoreForTests();
  });

  it("authenticates seeded demo users with case-insensitive email", () => {
    const elena = DEMO_ACCOUNTS[0];
    const res = authenticateUser({
      email: `  ${elena.email.toUpperCase()}  `,
      password: elena.password,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.user.name).toBe("Elena Vance");
      expect(res.user.email).toBe("elena.vance@aurelia.finance");
      expect(res.user.initials).toBe("EV");
    }

    const marcus = DEMO_ACCOUNTS[1];
    const res2 = authenticateUser({
      email: marcus.email,
      password: marcus.password,
    });
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      expect(res2.user.name).toBe("Marcus Sterling");
      expect(res2.user.tier).toBe("Institutional Pro");
    }
  });

  it("rejects invalid sign-in fields and incorrect credentials", () => {
    const badFormat = authenticateUser({ email: "invalid", password: "" });
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) {
      expect(badFormat.fieldErrors?.email).toBeTruthy();
      expect(badFormat.fieldErrors?.password).toBeTruthy();
    }

    const wrongPass = authenticateUser({
      email: "elena.vance@aurelia.finance",
      password: "WrongPassword123",
    });
    expect(wrongPass.ok).toBe(false);
    if (!wrongPass.ok) {
      expect(wrongPass.error).toMatch(/invalid email or password/i);
    }

    const unknownUser = authenticateUser({
      email: "nobody@aurelia.finance",
      password: "Aurelia2026!",
    });
    expect(unknownUser.ok).toBe(false);
  });

  it("registers a new user and immediately supports sign-in", () => {
    const created = registerUser({
      name: "Sophia Laurent",
      email: "Sophia.Laurent@example.com",
      password: "SecurePassword99!",
    });

    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.user.name).toBe("Sophia Laurent");
      expect(created.user.email).toBe("sophia.laurent@example.com");
      expect(created.user.initials).toBe("SL");
      expect(created.user.accountSuffix).toMatch(/^\d{4}$/);
    }

    const signedIn = authenticateUser({
      email: "sophia.laurent@example.com",
      password: "SecurePassword99!",
    });
    expect(signedIn.ok).toBe(true);
    if (signedIn.ok) {
      expect(signedIn.user.name).toBe("Sophia Laurent");
    }
  });

  it("rejects duplicate registrations and weak inputs", () => {
    const duplicate = registerUser({
      name: "Elena Clone",
      email: "ELENA.VANCE@aurelia.finance",
      password: "Password123!",
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.fieldErrors?.email).toMatch(/already registered/i);
    }

    const weak = registerUser({
      name: "A",
      email: "bad-email",
      password: "short",
    });
    expect(weak.ok).toBe(false);
    if (!weak.ok) {
      expect(weak.fieldErrors?.name).toBeTruthy();
      expect(weak.fieldErrors?.email).toBeTruthy();
      expect(weak.fieldErrors?.password).toBeTruthy();
    }
  });
});
