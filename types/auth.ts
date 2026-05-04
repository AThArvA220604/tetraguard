import type { UUID } from "./common";

export type UserRole =
  | "analyst"
  | "investigator"
  | "mlro"           // Money Laundering Reporting Officer
  | "compliance_officer"
  | "admin";

export interface User {
  id: UUID;
  email: string;
  fullName: string;
  roles: UserRole[];
  avatarUrl?: string;
  organization: string;
}

export interface Session {
  user: User;
  accessToken: string;
  expiresAt: number;
}
