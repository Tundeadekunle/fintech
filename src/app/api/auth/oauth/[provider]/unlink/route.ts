import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { unlinkOAuthProvider } from "@/lib/auth";
import { isOAuthProvider } from "@/lib/oauth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { provider } = await context.params;
  if (!isOAuthProvider(provider)) {
    return NextResponse.json(
      { error: "Unsupported OAuth provider." },
      { status: 400 }
    );
  }

  const result = unlinkOAuthProvider(user, provider);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
