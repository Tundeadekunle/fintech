import { NextResponse } from "next/server";
import { getCurrentUser, setSignedCookie } from "@/lib/session";
import { getSecurityOverview } from "@/lib/auth";
import {
  deriveRpId,
  generateWebAuthnChallenge,
  toBase64Url,
} from "@/lib/passkeys";

import { WEBAUTHN_REG_COOKIE } from "@/lib/auth-cookies";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const origin =
    request.headers.get("origin") || new URL(request.url).origin;
  const rpId = deriveRpId(origin);
  const challenge = generateWebAuthnChallenge();
  const overview = getSecurityOverview(user);

  await setSignedCookie(
    WEBAUTHN_REG_COOKIE,
    "webauthn_reg",
    { challenge, userId: user.id, rpId, origin },
    300
  );

  return NextResponse.json(
    {
      challenge,
      rp: {
        name: "Aurelia Private Treasury",
        id: rpId,
      },
      user: {
        id: toBase64Url(Buffer.from(user.id, "utf8")),
        name: user.email,
        displayName: user.name,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 }, // ES256 (ECDSA P-256)
        { type: "public-key", alg: -257 }, // RS256
      ],
      timeout: 60000,
      attestation: "none",
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
      excludeCredentials: overview.passkeys.map((p) => ({
        id: p.id,
        type: "public-key",
        transports: p.transports,
      })),
    },
    { status: 200 }
  );
}
