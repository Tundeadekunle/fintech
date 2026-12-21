import { NextResponse } from "next/server";
import { setSignedCookie } from "@/lib/session";
import { getAllowedPasskeysForEmail } from "@/lib/auth";
import { deriveRpId, generateWebAuthnChallenge } from "@/lib/passkeys";

import { WEBAUTHN_AUTH_COOKIE } from "@/lib/auth-cookies";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const origin =
    request.headers.get("origin") || new URL(request.url).origin;
  const rpId = deriveRpId(origin);
  const challenge = generateWebAuthnChallenge();

  const candidates = getAllowedPasskeysForEmail(body.email);

  await setSignedCookie(
    WEBAUTHN_AUTH_COOKIE,
    "webauthn_auth",
    { challenge, rpId, origin },
    300
  );

  return NextResponse.json(
    {
      challenge,
      rpId,
      timeout: 60000,
      userVerification: "preferred",
      allowCredentials: candidates.map((p) => ({
        id: p.id,
        type: "public-key",
        transports: p.transports,
      })),
    },
    { status: 200 }
  );
}
