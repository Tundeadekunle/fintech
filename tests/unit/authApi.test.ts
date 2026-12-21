import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { resetUserStoreForTests } from "@/lib/auth";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/session-token";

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
import { POST as signupPOST } from "@/app/api/auth/signup/route";
import { POST as signoutPOST } from "@/app/api/auth/signout/route";
import { GET as sessionGET } from "@/app/api/auth/session/route";
import { proxy } from "@/proxy";

describe("Auth API Route Handlers & Proxy", () => {
  beforeEach(() => {
    cookieJar.clear();
    resetUserStoreForTests();
  });

  it("handles sign-in, session check, and sign-out lifecycle", async () => {
    // Initially unauthenticated
    const initialRes = await sessionGET();
    const initialBody = await initialRes.json();
    expect(initialBody).toEqual({ authenticated: false, user: null });

    // Invalid sign-in returns 401
    const badRes = await signinPOST(
      new Request("http://localhost:3000/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "elena.vance@aurelia.finance",
          password: "wrong",
        }),
      })
    );
    expect(badRes.status).toBe(401);
    expect(cookieJar.has(SESSION_COOKIE_NAME)).toBe(false);

    // Valid sign-in returns 200 and sets HttpOnly session cookie
    const okRes = await signinPOST(
      new Request("http://localhost:3000/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "elena.vance@aurelia.finance",
          password: "Aurelia2026!",
        }),
      })
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.user.name).toBe("Elena Vance");

    const storedCookie = cookieJar.get(SESSION_COOKIE_NAME);
    expect(storedCookie).toBeDefined();
    expect(storedCookie?.options?.httpOnly).toBe(true);
    expect(storedCookie?.options?.sameSite).toBe("lax");

    // Session endpoint recognizes authenticated user
    const activeRes = await sessionGET();
    const activeBody = await activeRes.json();
    expect(activeBody.authenticated).toBe(true);
    expect(activeBody.user.email).toBe("elena.vance@aurelia.finance");

    // Sign out clears session cookie
    const outRes = await signoutPOST();
    expect(outRes.status).toBe(200);
    expect(cookieJar.has(SESSION_COOKIE_NAME)).toBe(false);

    const afterOutRes = await sessionGET();
    expect(await afterOutRes.json()).toEqual({ authenticated: false, user: null });
  });

  it("handles sign-up validation, creation, and duplicate conflicts", async () => {
    const invalidRes = await signupPOST(
      new Request("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "X", email: "bad", password: "123" }),
      })
    );
    expect(invalidRes.status).toBe(400);

    const createRes = await signupPOST(
      new Request("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Nadia Okafor",
          email: "nadia@aurelia.finance",
          password: "StrongPassword1!",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const createBody = await createRes.json();
    expect(createBody.user.name).toBe("Nadia Okafor");
    expect(createBody.user.initials).toBe("NO");
    expect(cookieJar.has(SESSION_COOKIE_NAME)).toBe(true);

    const conflictRes = await signupPOST(
      new Request("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Nadia Again",
          email: "nadia@aurelia.finance",
          password: "StrongPassword1!",
        }),
      })
    );
    expect(conflictRes.status).toBe(409);
  });

  it("protects routes correctly via Next.js 16 proxy", async () => {
    // Unauthenticated access to "/" redirects to "/login"
    const anonHome = await proxy(new NextRequest("http://localhost:3000/"));
    expect(anonHome.status).toBe(307);
    expect(anonHome.headers.get("location")).toBe("http://localhost:3000/login");

    // Unauthenticated access to "/login" is allowed
    const anonLogin = await proxy(new NextRequest("http://localhost:3000/login"));
    expect(anonLogin.status).toBe(200);

    // Tampered cookie on "/" still redirects to "/login"
    const tamperedHome = await proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=forged.token` },
      })
    );
    expect(tamperedHome.status).toBe(307);
    expect(tamperedHome.headers.get("location")).toBe("http://localhost:3000/login");

    // Authenticated user on "/" passes through
    const validToken = await createSessionToken({
      id: "usr-elena",
      name: "Elena Vance",
      email: "elena.vance@aurelia.finance",
      initials: "EV",
      tier: "Private Client",
      accountSuffix: "8842",
    });

    const authedHome = await proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${validToken}` },
      })
    );
    expect(authedHome.status).toBe(200);

    // Authenticated user on "/login" redirects to "/"
    const authedLogin = await proxy(
      new NextRequest("http://localhost:3000/login", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${validToken}` },
      })
    );
    expect(authedLogin.status).toBe(307);
    expect(authedLogin.headers.get("location")).toBe("http://localhost:3000/");
  });
});
