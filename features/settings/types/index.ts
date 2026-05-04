import type { ISO8601, UserRole } from "@/types";

export interface OrgSettings {
  name: string;
  domain: string;
  region: string;
  plan: "starter" | "growth" | "enterprise";
  industry: string;
  primaryRegulators: string[];
}

export interface OrgMember {
  id: string;
  fullName: string;
  email: string;
  roles: UserRole[];
  status: "active" | "invited" | "suspended";
  lastActiveAt?: ISO8601;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;          // first 8 chars, the rest is hidden
  scopes: string[];
  createdAt: ISO8601;
  createdBy: string;
  lastUsedAt?: ISO8601;
}
