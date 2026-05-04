export { CasesTable } from "./components/cases-table";
export { CaseDetail } from "./components/case-detail";
export { CasePriorityPill } from "./components/case-priority-pill";
export { CaseStateStrip } from "./components/case-state-strip";
export { CaseTimeline } from "./components/case-timeline";

export {
  useCases,
  useCase,
  useCaseTimeline,
  useTransitionCase,
  useCreateCase,
  caseKeys,
} from "./hooks/use-cases";

export {
  CASE_STATES,
  CASE_STATE_LABELS,
  TRANSITIONS,
  allowedTransitions,
} from "./lib/state-machine";

export type {
  CaseFilters as CaseFiltersType,
  TransitionCasePayload,
  CreateCasePayload,
  CaseTimelineEntry,
} from "./types";
