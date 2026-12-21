import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { removeUserPasskey } from "@/lib/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const removed = removeUserPasskey(user, decodedId);

  if (!removed) {
    return NextResponse.json({ error: "Passkey not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
