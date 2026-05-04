import type { User, UserRole } from "@/types";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  expiresAt: number;
}

export interface SeedUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  roles: UserRole[];
  organization: string;
  avatarUrl?: string;
}
