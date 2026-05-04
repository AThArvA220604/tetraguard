import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

/** Skip JwtAuthGuard for endpoints like /auth/login, /health. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
