import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import type { UserRole } from "@/types";

export interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  roles: UserRole[];
  org: string;
  iat?: number;
  exp?: number;
}

const ALG = "HS256";
const TOKEN_TTL_SEC = 60 * 60 * 8; // 8 hours

function getSecret(): Uint8Array {
  const secret = env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 chars long");
  }
  return new TextEncoder().encode(secret);
}

export async function issueToken(payload: Omit<JwtPayload, "iat" | "exp">): Promise<{
  token: string;
  expiresAt: number;
}> {
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SEC;
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .setSubject(payload.sub)
    .sign(getSecret());
  return { token, expiresAt: expiresAt * 1000 };
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: [ALG] });
    return payload as JwtPayload;
  } catch {
    return null;
  }
}
