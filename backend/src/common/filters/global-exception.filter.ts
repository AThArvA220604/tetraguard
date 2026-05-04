import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL";
    let message = "Internal server error";
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "object" && body !== null) {
        const b = body as { code?: string; message?: string | string[]; details?: unknown };
        code = b.code ?? mapStatusToCode(status);
        message = Array.isArray(b.message) ? b.message.join("; ") : b.message ?? exception.message;
        details = b.details;
      } else {
        message = String(body);
        code = mapStatusToCode(status);
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002 unique violation, P2025 record not found, etc.
      if (exception.code === "P2002") {
        status = HttpStatus.CONFLICT;
        code = "CONFLICT";
        message = "A record with these values already exists";
      } else if (exception.code === "P2025") {
        status = HttpStatus.NOT_FOUND;
        code = "NOT_FOUND";
        message = "Record not found";
      } else {
        code = "DATABASE_ERROR";
        message = "Database error";
      }
    } else {
      this.logger.error(exception);
    }

    res.status(status).json({
      code,
      message,
      details,
      requestId: req.headers["x-request-id"],
    });
  }
}

function mapStatusToCode(status: number): string {
  switch (status) {
    case 400: return "VALIDATION";
    case 401: return "UNAUTHENTICATED";
    case 403: return "FORBIDDEN";
    case 404: return "NOT_FOUND";
    case 409: return "CONFLICT";
    case 429: return "RATE_LIMITED";
    default: return "INTERNAL";
  }
}
