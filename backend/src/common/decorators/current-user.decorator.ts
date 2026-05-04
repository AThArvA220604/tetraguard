import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export interface CurrentUserPayload {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  org: string;
}

/**
 * Extract the JWT payload as a strongly-typed parameter.
 *   foo(@CurrentUser() user: CurrentUserPayload) { ... }
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserPayload => {
    const req = ctx.switchToHttp().getRequest();
    return {
      id: req.user.sub,
      email: req.user.email,
      fullName: req.user.fullName,
      roles: req.user.roles,
      org: req.user.org,
    };
  }
);
