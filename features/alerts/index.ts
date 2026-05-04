/**
 * Public API of the Alerts feature.
 *
 * Other features and pages import ONLY from this barrel.
 * Internals (services, mocks, store) stay private.
 */

// Components
export { AlertsTable } from "./components/alerts-table";
export { AlertFilters } from "./components/alert-filters";
export { AlertsBulkBar } from "./components/alerts-bulk-bar";
export { SeverityBadge } from "./components/severity-badge";
export { AlertStatusPill } from "./components/alert-status-pill";

// Hooks (for cross-feature use, e.g., dashboard alert feed)
export {
  useAlerts,
  useAlert,
  useAlertStats,
  useAssignAlert,
  useResolveAlert,
  useEscalateAlert,
  alertKeys,
} from "./hooks/use-alerts";

// Types
export type {
  AlertFilters as AlertFiltersType,
  AssignAlertPayload,
  ResolveAlertPayload,
  EscalateAlertPayload,
} from "./types";
