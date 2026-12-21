import { cookies, headers } from "next/headers";
import type { AuthUser, SessionPayload } from "@/types/auth";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  signEphemeralToken,
  verifyEphemeralToken,
  verifySessionToken,
} from "@/lib/session-token";

async function shouldUseSecureCookie(): Promise<boolean> {
  try {
    const hdrs = await headers();
    const proto = hdrs.get("x-forwarded-proto");
    if (proto) return proto === "https";
    const origin = hdrs.get("origin");
    if (origin) return origin.startsWith("https://");
  } catch {
    // Fallback when headers are unavailable
  }
  return false;
}

export async function createSession(user: AuthUser): Promise<string> {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });

  return token;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  return session?.user ?? null;
}

export async function setSignedCookie<T>(
  name: string,
  purpose: string,
  data: T,
  maxAgeSeconds = 300
): Promise<void> {
  const token = await signEphemeralToken(purpose, data, maxAgeSeconds);
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();

  cookieStore.set(name, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export async function getSignedCookie<T>(
  name: string,
  purpose: string
): Promise<T | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(name)?.value;
  return verifyEphemeralToken<T>(raw, purpose);
}

export async function deleteSignedCookie(name: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(name);
}
