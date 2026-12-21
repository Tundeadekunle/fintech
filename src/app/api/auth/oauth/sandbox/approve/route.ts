import { NextResponse } from "next/server";
import {
  createSandboxAuthorizationCode,
  isOAuthProvider,
} from "@/lib/oauth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    provider?: string;
    state?: string;
    codeChallenge?: string;
    email?: string;
    name?: string;
  };

  if (
    !body.provider ||
    !isOAuthProvider(body.provider) ||
    !body.state ||
    !body.codeChallenge ||
    !body.email
  ) {
    return NextResponse.json(
      { error: "Invalid OAuth authorization parameters." },
      { status: 400 }
    );
  }

  const code = await createSandboxAuthorizationCode({
    provider: body.provider,
    codeChallenge: body.codeChallenge,
    email: body.email.trim().toLowerCase(),
    name: (body.name || "").trim() || body.email.split("@")[0],
  });

  const origin = new URL(request.url).origin;
  const callbackUrl = new URL(
    `/api/auth/oauth/${body.provider}/callback`,
    origin
  );
  callbackUrl.searchParams.set("code", code);
  callbackUrl.searchParams.set("state", body.state);

  return NextResponse.json(
    { redirectUrl: callbackUrl.toString() },
    { status: 200 }
  );
}
