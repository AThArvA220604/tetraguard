import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { code: "UNAUTHENTICATED", message: "No active session" },
      { status: 401 }
    );
  }

  return NextResponse.json({
    user: {
      id: session.sub,
      email: session.email,
      fullName: session.fullName,
      roles: session.roles,
      organization: session.org,
    },
  });
}
