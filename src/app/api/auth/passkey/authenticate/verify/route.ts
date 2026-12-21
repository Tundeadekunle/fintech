import { NextResponse } from "next/server";
import {
  createSession,
  deleteSignedCookie,
  getSignedCookie,
} from "@/lib/session";
import { findPasskeyOwner, recordPasskeyAuthentication } from "@/lib/auth";
import { verifyAssertionResponse } from "@/lib/passkeys";
import { WEBAUTHN_AUTH_COOKIE } from "@/lib/auth-cookies";

interface AuthChallenge {
  challenge: string;
  rpId: string;
  origin: string;
}

export async function POST(request: Request) {
  const storedChallenge = await getSignedCookie<AuthChallenge>(
    WEBAUTHN_AUTH_COOKIE,
    "webauthn_auth"
  );
  if (!storedChallenge) {
    return NextResponse.json(
      { error: "Passkey sign-in challenge expired. Please try again." },
      { status: 400 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    signature?: string;
  };

  if (!body.id) {
    return NextResponse.json(
      { error: "Missing passkey credential identifier." },
      { status: 400 }
    );
  }

  const match = findPasskeyOwner(body.id);
  if (!match) {
    return NextResponse.json(
      { error: "No Aurelia account matches this passkey." },
      { status: 401 }
    );
  }

  const verified = verifyAssertionResponse({
    storedPasskey: match.passkey,
    clientDataJSON: body.clientDataJSON || "",
    authenticatorData: body.authenticatorData || "",
    signature: body.signature || "",
    expectedChallenge: storedChallenge.challenge,
    expectedOrigin: storedChallenge.origin,
    expectedRpId: storedChallenge.rpId,
  });

  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: 401 });
  }

  const user = recordPasskeyAuthentication(body.id, verified.newCounter);
  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 401 });
  }

  await deleteSignedCookie(WEBAUTHN_AUTH_COOKIE);
  await createSession(user);

  return NextResponse.json({ user }, { status: 200 });
}
