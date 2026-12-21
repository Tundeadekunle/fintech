import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { beginTotpSetup } from "@/lib/auth";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const setup = beginTotpSetup(user);
  return NextResponse.json(setup, { status: 200 });
}
