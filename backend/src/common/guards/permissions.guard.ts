import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PERMISSIONS_KEY } from "../decorators/permissions.decorator";

/**
 * Server-side enforcement of the RBAC matrix.
 *
 * IMPORTANT: This MUST mirror lib/auth/rbac.ts on the frontend. If they drift,
 * the UI will let users click buttons the backend rejects (or vice versa).
 *
 * In a production deployment, generate this file and the frontend's rbac.ts
 * from a shared spec (e.g. `packages/contracts/rbac.ts` in a monorepo).
 */
const PERMISSIONS = {
  "alerts.view": ["analyst", "investigator", "mlro", "admin"],
  "alerts.assign": ["investigator", "mlro", "admin"],
  "alerts.resolve": ["investigator", "mlro", "admin"],
  "cases.view": ["analyst", "investigator", "mlro", "compliance_officer", "admin"],
  "cases.create": ["investigator", "mlro", "admin"],
  "cases.escalate": ["investigator", "mlro", "admin"],
  "cases.close": ["mlro", "admin"],
  "cases.file_sar": ["mlro", "admin"],
  "kyc.view": ["analyst", "investigator", "mlro", "compliance_officer", "admin"],
  "kyc.approve": ["investigator", "mlro", "admin"],
  "kyc.reject": ["investigator", "mlro", "admin"],
  "transactions.view": ["analyst", "investigator", "mlro", "admin"],
  "transactions.flag": ["investigator", "mlro", "admin"],
  "transactions.block": ["mlro", "admin"],
  "audit.view": ["mlro", "compliance_officer", "admin"],
  "audit.export": ["compliance_officer", "admin"],
  "settings.manage": ["admin"],
  "users.manage": ["admin"],
} as const;

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required?.length) return true;

    const req = ctx.switchToHttp().getRequest();
    const roles: string[] = req.user?.roles ?? [];

    const allowed = required.some((perm) => {
      const allowedRoles = (PERMISSIONS as Record<string, readonly string[]>)[perm];
      if (!allowedRoles) return false;
      return roles.some((r) => allowedRoles.includes(r));
    });

    if (!allowed) {
      throw new ForbiddenException({
        code: "INSUFFICIENT_PERMISSIONS",
        message: "Your role doesn't allow this action",
        details: { required, your_roles: roles },
      });
    }
    return true;
  }
}
