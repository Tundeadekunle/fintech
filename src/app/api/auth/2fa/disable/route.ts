import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { disableUserTotp } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    codeOrPassword?: string;
  };
  const input =
    typeof body.codeOrPassword === "string" ? body.codeOrPassword : "";

  const result = disableUserTotp(user, input);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
