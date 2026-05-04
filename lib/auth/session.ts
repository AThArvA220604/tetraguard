import { cookies } from "next/headers";
import { verifyToken, type JwtPayload } from "./jwt";

export const SESSION_COOKIE = "tg_session";

/**
 * Read the current session from the encrypted cookie.
 * Returns null if no cookie or invalid/expired token.
 *
 * Use in:
 * - Server Components (e.g. (platform)/layout.tsx for the auth guard)
 * - Route Handlers that need to check the user
 */
export async function getServerSession(): Promise<JwtPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}
