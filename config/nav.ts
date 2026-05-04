import {
  LayoutDashboard,
  AlertOctagon,
  Briefcase,
  ArrowLeftRight,
  UserCheck,
  ShieldAlert,
  TrendingUp,
  Network,
  Sparkles,
  ScrollText,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/rbac";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  perm?: Permission;
  badge?: { label: string; tone?: "brand" | "success" | "warning" | "critical" };
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    label: "Operations",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      {
        label: "Alerts",
        href: "/alerts",
        icon: AlertOctagon,
        perm: "alerts.view",
        badge: { label: "12", tone: "critical" },
      },
      { label: "Cases", href: "/cases", icon: Briefcase, perm: "cases.view" },
      {
        label: "Transactions",
        href: "/transactions",
        icon: ArrowLeftRight,
        perm: "transactions.view",
      },
    ],
  },
  {
    label: "Compliance",
    items: [
      { label: "KYC", href: "/kyc", icon: UserCheck, perm: "kyc.view" },
      { label: "Sanctions", href: "/sanctions", icon: ShieldAlert },
      { label: "Risk Scoring", href: "/risk-scoring", icon: TrendingUp },
      { label: "Network", href: "/network", icon: Network },
    ],
  },
  {
    label: "Intelligence",
    items: [
      {
        label: "SentinelX",
        href: "/sentinel",
        icon: Sparkles,
        perm: "sentinel.chat",
        badge: { label: "AI", tone: "brand" },
      },
      { label: "Audit Logs", href: "/audit-logs", icon: ScrollText, perm: "audit.view" },
    ],
  },
];

export const SETTINGS_NAV: NavItem = {
  label: "Settings",
  href: "/settings",
  icon: Settings,
};
