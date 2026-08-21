"use client";

import { X } from "lucide-react";
import { useOps } from "@/components/ops/ops-provider";
import { getAutomationToastMessage } from "@/lib/stock-automation";

export function AutomationToast() {
  const { toastEvent, dismissToast } = useOps();

  if (!toastEvent) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4 sm:justify-end sm:px-6">
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border border-teal-200 bg-white px-4 py-3 shadow-lg"
      >
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
            {toastEvent.automationName}
          </p>
          <p className="mt-0.5 text-sm font-medium text-slate-900">
            {getAutomationToastMessage(toastEvent)}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
