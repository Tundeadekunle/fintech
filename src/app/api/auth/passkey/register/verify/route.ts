import { NextResponse } from "next/server";
import {
  deleteSignedCookie,
  getCurrentUser,
  getSignedCookie,
} from "@/lib/session";
import { addUserPasskey } from "@/lib/auth";
import { verifyRegistrationResponse } from "@/lib/passkeys";
import { WEBAUTHN_REG_COOKIE } from "@/lib/auth-cookies";

interface RegChallenge {
  challenge: string;
  userId: string;
  rpId: string;
  origin: string;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const storedChallenge = await getSignedCookie<RegChallenge>(
    WEBAUTHN_REG_COOKIE,
    "webauthn_reg"
  );
  if (!storedChallenge || storedChallenge.userId !== user.id) {
    return NextResponse.json(
      { error: "Passkey registration challenge expired. Please try again." },
      { status: 400 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    publicKey?: string;
    publicKeyAlgorithm?: number;
    transports?: string[];
  };

  const verified = verifyRegistrationResponse({
    credentialId: body.id || "",
    clientDataJSON: body.clientDataJSON || "",
    authenticatorData: body.authenticatorData || "",
    publicKeySpki: body.publicKey || "",
    algorithm: typeof body.publicKeyAlgorithm === "number" ? body.publicKeyAlgorithm : -7,
    expectedChallenge: storedChallenge.challenge,
    expectedOrigin: storedChallenge.origin,
    expectedRpId: storedChallenge.rpId,
  });

  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: 400 });
  }

  const passkeyRecord = {
    id: body.id!,
    name: (body.name || "").trim() || "Security Passkey",
    publicKeySpki: body.publicKey!,
    algorithm: typeof body.publicKeyAlgorithm === "number" ? body.publicKeyAlgorithm : -7,
    counter: verified.signCount,
    createdAt: new Date().toISOString(),
    transports: Array.isArray(body.transports) ? body.transports : undefined,
  };

  const added = addUserPasskey(user, passkeyRecord);
  if (!added.ok) {
    return NextResponse.json({ error: added.error }, { status: 409 });
  }

  await deleteSignedCookie(WEBAUTHN_REG_COOKIE);

  return NextResponse.json(
    {
      passkey: {
        id: passkeyRecord.id,
        name: passkeyRecord.name,
        createdAt: passkeyRecord.createdAt,
        transports: passkeyRecord.transports,
      },
    },
    { status: 201 }
  );
}
