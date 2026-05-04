import { SetMetadata } from "@nestjs/common";

export const PERMISSIONS_KEY = "permissions";

/**
 * Declarative permission requirement on a controller method.
 *
 * Usage:
 *   @RequirePermissions("cases.escalate")
 *   @Post(":id/escalate")
 *   escalate(@Param("id") id: string) { ... }
 *
 * Pair with PermissionsGuard registered globally.
 */
export const RequirePermissions = (...perms: string[]) =>
  SetMetadata(PERMISSIONS_KEY, perms);
