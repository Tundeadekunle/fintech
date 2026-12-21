import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { confirmTotpEnable } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { code?: string };
  const code = typeof body.code === "string" ? body.code : "";
  const result = confirmTotpEnable(user, code);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(
    { ok: true, backupCodes: result.backupCodes },
    { status: 200 }
  );
}
