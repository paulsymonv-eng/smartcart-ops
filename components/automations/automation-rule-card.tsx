"use client";

import { formatNumber } from "@/lib/format";
import type { AutomationDefinition } from "@/lib/types";
import { EnabledBadge } from "@/components/ui/badge";

type AutomationRuleCardProps = {
  definition: AutomationDefinition;
  enabled: boolean;
  pending?: boolean;
  saving?: boolean;
  runCount: number;
  lastTriggered: string;
  onToggle: () => void;
  actionLabel?: string;
  onRun?: () => void;
  runPending?: boolean;
  runBusyLabel?: string;
  hint?: string;
};

export function AutomationRuleCard({
  definition,
  enabled,
  pending = false,
  saving = false,
  runCount,
  lastTriggered,
  onToggle,
  actionLabel,
  onRun,
  runPending = false,
  runBusyLabel = "Sending…",
  hint,
}: AutomationRuleCardProps) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{definition.name}</h2>
          <p className="mt-1 text-sm text-slate-500">{definition.description}</p>
        </div>
        <EnabledBadge enabled={enabled} />
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Trigger</dt>
          <dd className="mt-1 text-slate-700">{definition.trigger}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Action</dt>
          <dd className="mt-1 text-slate-700">{definition.action}</dd>
        </div>
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 px-3 py-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Times triggered
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{formatNumber(runCount)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Last triggered
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{lastTriggered}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-busy={saving}
            disabled={pending}
            aria-label={`${enabled ? "Disable" : "Enable"} ${definition.name}`}
            onClick={onToggle}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              enabled ? "bg-teal-600" : "bg-slate-300"
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                enabled ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
          {saving ? "Saving…" : enabled ? "Enabled" : "Disabled"}
        </div>

        {onRun ? (
          <button
            type="button"
            onClick={onRun}
            disabled={!enabled || runPending}
            aria-busy={runPending}
            className="h-9 rounded-lg bg-teal-700 px-3 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {runPending ? runBusyLabel : (actionLabel ?? "Run")}
          </button>
        ) : null}
      </div>
      {hint ? <p className="mt-3 text-xs text-slate-500">{hint}</p> : null}
    </article>
  );
}
