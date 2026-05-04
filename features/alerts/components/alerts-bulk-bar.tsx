"use client";

import { motion, AnimatePresence } from "framer-motion";
import { UserPlus, X, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAlertsWorkbench } from "../store/alerts-workbench.store";
import { useAssignAlert } from "../hooks/use-alerts";
import { Can } from "@/components/auth/can";

export function AlertsBulkBar() {
  const selectedIds = useAlertsWorkbench((s) => s.selectedIds);
  const clearSelection = useAlertsWorkbench((s) => s.clearSelection);
  const assign = useAssignAlert();

  const count = selectedIds.size;

  const handleAssignToMe = async () => {
    for (const id of selectedIds) {
      await assign.mutateAsync({ alertId: id, assigneeId: "u_01" });
    }
    clearSelection();
  };

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 16, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40"
        >
          <div className="glass rounded-xl shadow-lg px-4 py-2.5 flex items-center gap-3">
            <button
              onClick={clearSelection}
              className="p-1 rounded hover:bg-subtle text-fg-muted hover:text-fg"
              aria-label="Clear selection"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-fg tabular">
              {count} selected
            </span>
            <div className="h-4 w-px bg-border-subtle" />
            <Can perm="alerts.assign">
              <Button size="sm" variant="outline" onClick={handleAssignToMe} disabled={assign.isPending}>
                <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                Assign to me
              </Button>
            </Can>
            <Can perm="cases.escalate">
              <Button size="sm" variant="outline">
                <ChevronUp className="h-3.5 w-3.5 mr-1.5" />
                Escalate
              </Button>
            </Can>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
