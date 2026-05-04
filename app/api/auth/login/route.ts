import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { usersStore } from "@/lib/auth/users-store";
import { issueToken } from "@/lib/auth/jwt";
import { SESSION_COOKIE } from "@/lib/auth/session";

export const runtime = "nodejs";

const Schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION", message: "Invalid email or password" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await usersStore.findByEmail(email);
    if (!user) {
      return NextResponse.json(
        { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const ok = await usersStore.verifyPassword(user, password);
    if (!ok) {
      return NextResponse.json(
        { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const { token, expiresAt } = await issueToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      roles: user.roles,
      org: user.organization,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roles: user.roles,
        organization: user.organization,
        avatarUrl: user.avatarUrl,
      },
      accessToken: token,
      expiresAt,
    });

    res.cookies.set({
      name: SESSION_COOKIE,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { code: "INTERNAL", message: "Something went wrong" },
      { status: 500 }
    );
  }
}
