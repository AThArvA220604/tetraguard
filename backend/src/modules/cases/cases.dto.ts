import { IsArray, IsEnum, IsOptional, IsString, IsUUID, Length } from "class-validator";

const CASE_STATES = ["new", "investigating", "escalated", "pending_review", "resolved", "closed"] as const;
const CASE_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export class CreateCaseDto {
  @IsUUID()
  customerId!: string;

  @IsArray()
  @IsUUID("4", { each: true })
  alertIds!: string[];

  @IsEnum(CASE_PRIORITIES)
  priority!: (typeof CASE_PRIORITIES)[number];

  @IsString()
  @Length(1, 200)
  title!: string;
}

export class TransitionCaseDto {
  @IsEnum(CASE_STATES)
  to!: (typeof CASE_STATES)[number];

  @IsString()
  @IsOptional()
  @Length(0, 1000)
  note?: string;
}
