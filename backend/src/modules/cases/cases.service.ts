import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CaseState } from "@prisma/client";
import { PrismaService } from "../common/prisma.service";
import type { CurrentUserPayload } from "../../common/decorators/current-user.decorator";

/**
 * Valid case state transitions, mirrored from frontend lib/state-machine.ts.
 * Generate this file from a shared spec in production.
 */
const TRANSITIONS: Record<CaseState, Array<{ to: CaseState; perm: string }>> = {
  new: [
    { to: "investigating", perm: "cases.create" },
    { to: "closed", perm: "cases.close" },
  ],
  investigating: [
    { to: "escalated", perm: "cases.escalate" },
    { to: "resolved", perm: "cases.create" },
  ],
  escalated: [
    { to: "pending_review", perm: "cases.file_sar" },
    { to: "investigating", perm: "cases.escalate" },
  ],
  pending_review: [
    { to: "closed", perm: "cases.close" },
    { to: "investigating", perm: "cases.close" },
  ],
  resolved: [
    { to: "closed", perm: "cases.close" },
    { to: "investigating", perm: "cases.create" },
  ],
  closed: [
    { to: "investigating", perm: "cases.close" },
  ],
};

@Injectable()
export class CasesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(filters: { state?: CaseState; assigneeId?: string }) {
    return this.prisma.case.findMany({
      where: {
        ...(filters.state && { state: filters.state }),
        ...(filters.assigneeId && { assignedToId: filters.assigneeId }),
      },
      orderBy: { openedAt: "desc" },
      take: 100,
    });
  }

  async byId(id: string) {
    const c = await this.prisma.case.findUnique({
      where: { id },
      include: { customer: true, assignedTo: true, alerts: true },
    });
    if (!c) throw new NotFoundException({ code: "CASE_NOT_FOUND", message: "Case not found" });
    return c;
  }

  /**
   * Transition with full state-machine + RBAC enforcement.
   * Returns the updated case + an _audit envelope for the AuditInterceptor.
   */
  async transition(id: string, to: CaseState, user: CurrentUserPayload) {
    const current = await this.byId(id);

    const valid = TRANSITIONS[current.state].find((t) => t.to === to);
    if (!valid) {
      throw new BadRequestException({
        code: "INVALID_TRANSITION",
        message: `Cannot transition from ${current.state} to ${to}`,
        details: { allowed: TRANSITIONS[current.state].map((t) => t.to) },
      });
    }

    // Double-check RBAC server-side (the route guard checks too — this is defense in depth).
    if (!user.roles.some((role) => transitionRoleAllowed(role, valid.perm))) {
      throw new BadRequestException({
        code: "INSUFFICIENT_PERMISSIONS",
        message: `Your role cannot perform this transition`,
      });
    }

    const updated = await this.prisma.case.update({
      where: { id },
      data: {
        state: to,
        ...(to === "closed" && { closedAt: new Date() }),
      },
    });

    return {
      ...updated,
      _audit: {
        entityId: id,
        before: { state: current.state },
        after: { state: to },
      },
    };
  }
}

const ROLE_PERMS: Record<string, string[]> = {
  analyst: ["cases.view"],
  investigator: ["cases.view", "cases.create", "cases.escalate"],
  mlro: ["cases.view", "cases.create", "cases.escalate", "cases.close", "cases.file_sar"],
  admin: ["cases.view", "cases.create", "cases.escalate", "cases.close", "cases.file_sar"],
};

function transitionRoleAllowed(role: string, perm: string): boolean {
  return ROLE_PERMS[role]?.includes(perm) ?? false;
}
