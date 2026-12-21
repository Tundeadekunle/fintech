import { NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth";
import { createSession, setSignedCookie } from "@/lib/session";
import { MFA_CHALLENGE_COOKIE } from "@/lib/auth-cookies";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
    };

    const result = authenticateUser({
      email: typeof body.email === "string" ? body.email : "",
      password: typeof body.password === "string" ? body.password : "",
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, fieldErrors: result.fieldErrors },
        { status: 401 }
      );
    }

    if (result.mfaRequired) {
      await setSignedCookie(
        MFA_CHALLENGE_COOKIE,
        "mfa_challenge",
        {
          userId: result.user.id,
          name: result.user.name,
          email: result.user.email,
          initials: result.user.initials,
        },
        300
      );
      return NextResponse.json(
        {
          mfaRequired: true,
          userPreview: {
            name: result.user.name,
            email: result.user.email,
            initials: result.user.initials,
          },
        },
        { status: 200 }
      );
    }

    await createSession(result.user);
    return NextResponse.json({ user: result.user }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to complete sign-in right now." },
      { status: 500 }
    );
  }
}
