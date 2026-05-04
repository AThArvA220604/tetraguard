import {
  Body, Controller, Get, Param, Patch, Post, Query, UseInterceptors,
} from "@nestjs/common";
import { CasesService } from "./cases.service";
import { CreateCaseDto, TransitionCaseDto } from "./cases.dto";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { Audit } from "../../common/decorators/audit.decorator";
import { CurrentUser, type CurrentUserPayload } from "../../common/decorators/current-user.decorator";
import { AuditInterceptor } from "../../common/interceptors/audit.interceptor";

@Controller("cases")
@UseInterceptors(AuditInterceptor)
export class CasesController {
  constructor(private readonly cases: CasesService) {}

  @Get()
  @RequirePermissions("cases.view")
  list(
    @Query("state") state?: any,
    @Query("assignee") assignee?: string
  ) {
    return this.cases.list({ state, assigneeId: assignee });
  }

  @Get(":id")
  @RequirePermissions("cases.view")
  byId(@Param("id") id: string) {
    return this.cases.byId(id);
  }

  @Post()
  @RequirePermissions("cases.create")
  @Audit("case.create", "case")
  async create(@Body() dto: CreateCaseDto, @CurrentUser() user: CurrentUserPayload) {
    // Service implementation elided — same pattern as transition
    // returns { ...case, _audit: { entityId, before: null, after: { state: "new", ... } } }
    return { ok: true, dto, by: user.id };
  }

  @Patch(":id/transition")
  @RequirePermissions("cases.create", "cases.escalate", "cases.close", "cases.file_sar")
  @Audit("case.transition", "case")
  transition(
    @Param("id") id: string,
    @Body() dto: TransitionCaseDto,
    @CurrentUser() user: CurrentUserPayload
  ) {
    return this.cases.transition(id, dto.to, user);
  }
}
