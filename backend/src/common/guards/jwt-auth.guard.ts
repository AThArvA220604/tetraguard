import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Reflector } from "@nestjs/core";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  roles: string[];
  org: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest();
    const auth = req.headers.authorization as string | undefined;
    if (!auth?.startsWith("Bearer ")) {
      throw new UnauthorizedException({ code: "MISSING_TOKEN", message: "Missing bearer token" });
    }
    try {
      const payload: JwtPayload = await this.jwt.verifyAsync(auth.slice(7), {
        secret: process.env.JWT_SECRET,
      });
      // Attach to request — controllers + downstream pull this for audit + RBAC.
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException({ code: "INVALID_TOKEN", message: "Invalid or expired token" });
    }
  }
}
