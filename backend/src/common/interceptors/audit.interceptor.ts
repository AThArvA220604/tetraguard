import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable, tap } from "rxjs";
import { PrismaService } from "../../modules/common/prisma.service";
import { AUDIT_ACTION_KEY, type AuditMeta } from "../decorators/audit.decorator";

/**
 * Writes an append-only audit row after any successful mutation that has
 * an @Audit("action.name", "entityType") decorator.
 *
 * `before` and `after` are NOT captured here automatically — services pass them
 * back via the response body in a `_audit` field, which we strip before returning.
 *
 * This pattern keeps the audit decorator declarative without forcing a generic
 * "diff the entity" mechanism that breaks for compound operations.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.getAllAndOverride<AuditMeta>(AUDIT_ACTION_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!meta) return next.handle();

    const req = ctx.switchToHttp().getRequest();

    return next.handle().pipe(
      tap(async (result) => {
        try {
          const auditExtras = (result as { _audit?: { before?: unknown; after?: unknown; entityId: string } } | null)?._audit;
          await this.prisma.auditLog.create({
            data: {
              actorId: req.user?.sub ?? "system",
              actorRole: req.user?.roles?.[0] ?? "system",
              action: meta.action,
              entityType: meta.entityType,
              entityId: auditExtras?.entityId ?? req.params?.id ?? "unknown",
              before: (auditExtras?.before ?? null) as never,
              after: (auditExtras?.after ?? null) as never,
              requestId: req.headers["x-request-id"] as string | undefined,
              ip: req.ip,
            },
          });
          // Strip _audit before returning to client
          if (auditExtras && typeof result === "object" && result !== null) {
            delete (result as Record<string, unknown>)._audit;
          }
        } catch (err) {
          // Audit failures must NEVER break user requests, but they MUST be loud.
          this.logger.error(`Audit write failed: ${(err as Error).message}`);
        }
      })
    );
  }
}
