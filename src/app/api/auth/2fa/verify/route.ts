import { NextResponse } from "next/server";
import {
  createSession,
  deleteSignedCookie,
  getSignedCookie,
} from "@/lib/session";
import { verifyUserMfaCode } from "@/lib/auth";
import { MFA_CHALLENGE_COOKIE } from "@/lib/auth-cookies";

interface MfaChallengeData {
  userId: string;
  name: string;
  email: string;
  initials: string;
}

export async function GET() {
  const challenge = await getSignedCookie<MfaChallengeData>(
    MFA_CHALLENGE_COOKIE,
    "mfa_challenge"
  );
  if (!challenge) {
    return NextResponse.json({ active: false }, { status: 200 });
  }
  return NextResponse.json(
    {
      active: true,
      userPreview: {
        name: challenge.name,
        email: challenge.email,
        initials: challenge.initials,
      },
    },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  const challenge = await getSignedCookie<MfaChallengeData>(
    MFA_CHALLENGE_COOKIE,
    "mfa_challenge"
  );
  if (!challenge) {
    return NextResponse.json(
      { error: "Your 2FA verification session expired. Please sign in again." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { code?: string };
  const code = typeof body.code === "string" ? body.code : "";

  const result = verifyUserMfaCode(challenge.userId, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  await deleteSignedCookie(MFA_CHALLENGE_COOKIE);
  await createSession(result.user);

  return NextResponse.json(
    { user: result.user, usedBackupCode: result.usedBackupCode },
    { status: 200 }
  );
}
