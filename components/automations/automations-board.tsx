"use client";

import { useMemo, useSyncExternalStore } from "react";
import { AutomationRuleCard } from "@/components/automations/automation-rule-card";
import { AutomationSummaryCard } from "@/components/automations/automation-summary-card";
import { useOps } from "@/components/ops/ops-provider";
import { SupabaseStatusBanner } from "@/components/ops/supabase-status-banner";
import { automationCatalog } from "@/lib/automations-catalog";
import {
  getAutomationMetrics,
  getAutomationRunCount,
  getLastTriggeredAt,
} from "@/lib/automation-metrics";
import { getManilaDateKey } from "@/lib/datetime";
import type { AutomationId } from "@/lib/types";

const runActions: Partial<
  Record<AutomationId, { label: string; hint: string }>
> = {
  "vip-tagging": {
    label: "Evaluate customers",
    hint: "Tags shoppers who already meet VIP rules. Use Simulate if nobody new qualifies.",
  },
  "abandoned-cart": {
    label: "Send recovery messages",
    hint: "Processes mock carts that are still abandoned.",
  },
  "review-request": {
    label: "Deliver a qualifying order",
    hint: "Marks the next paid shipped order as Delivered.",
  },
};

function subscribeToTime() {
  return () => {};
}

function getManilaTodayKey() {
  return getManilaDateKey(new Date());
}

function getServerTodayKey() {
  return null;
}

export function AutomationsBoard() {
  const {
    events,
    automations,
    toggleAutomation,
    evaluateVipCustomers,
    simulateVipQualification,
    recoverAbandonedCarts,
    deliverNextQualifyingOrder,
    supabaseRead,
    automationWriteNotice,
    automationWritePendingId,
    cartRecoveryNotice,
    cartRecoveryPending,
    vipTaggingNotice,
    vipTaggingPending,
  } = useOps();

  const todayKey = useSyncExternalStore(subscribeToTime, getManilaTodayKey, getServerTodayKey);
  const summary = useMemo(
    () => getAutomationMetrics(events, automations, todayKey),
    [events, automations, todayKey],
  );

  const runHandlers: Partial<Record<AutomationId, () => void>> = {
    "vip-tagging": () => {
      void evaluateVipCustomers();
    },
    "abandoned-cart": recoverAbandonedCarts,
    "review-request": deliverNextQualifyingOrder,
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AutomationSummaryCard id="total" label="Total Automations" value={summary.totalAutomations} />
        <AutomationSummaryCard id="active" label="Active Automations" value={summary.activeAutomations} />
        <AutomationSummaryCard id="today" label="Runs Today" value={summary.runsToday} />
        <AutomationSummaryCard id="success" label="Successful Runs" value={summary.successfulRuns} />
      </section>

      <div className="space-y-1">
        <SupabaseStatusBanner
          label="automation settings"
          status={supabaseRead.automations}
          error={supabaseRead.automationsError}
        />
        <SupabaseStatusBanner
          label="abandoned carts"
          status={supabaseRead.carts}
          error={supabaseRead.cartsError}
        />
        {automationWriteNotice ? (
          <p
            className={`text-xs ${
              automationWriteNotice.tone === "success"
                ? "text-teal-700"
                : automationWriteNotice.tone === "warning"
                  ? "text-amber-700"
                  : "text-rose-700"
            }`}
            role="status"
          >
            {automationWriteNotice.message}
          </p>
        ) : null}
        {cartRecoveryNotice ? (
          <p
            className={`text-xs ${
              cartRecoveryNotice.tone === "success"
                ? "text-teal-700"
                : cartRecoveryNotice.tone === "warning"
                  ? "text-amber-700"
                  : "text-rose-700"
            }`}
            role="status"
          >
            {cartRecoveryNotice.message}
          </p>
        ) : null}
        {vipTaggingNotice ? (
          <p
            className={`text-xs ${
              vipTaggingNotice.tone === "success"
                ? "text-teal-700"
                : vipTaggingNotice.tone === "warning"
                  ? "text-amber-700"
                  : "text-rose-700"
            }`}
            role="status"
          >
            {vipTaggingNotice.message}
          </p>
        ) : null}
        {!automationWriteNotice && !cartRecoveryNotice && !vipTaggingNotice ? (
          <p className="text-xs text-slate-500">
            Automation toggles, abandoned-cart recovery, and VIP Evaluate Customers save to
            Supabase. Simulate VIP qualification remains local-only.
          </p>
        ) : null}
      </div>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {automationCatalog.map((definition) => (
          <AutomationRuleCard
            key={definition.id}
            definition={definition}
            enabled={automations[definition.id]}
            pending={
              Boolean(automationWritePendingId) || supabaseRead.automations === "loading"
            }
            saving={automationWritePendingId === definition.id}
            runCount={getAutomationRunCount(events, definition.name)}
            lastTriggered={getLastTriggeredAt(events, definition.name)}
            onToggle={() => void toggleAutomation(definition.id)}
            actionLabel={runActions[definition.id]?.label}
            hint={
              definition.id === "low-stock" || definition.id === "out-of-stock"
                ? "Triggered from Inventory → Adjust Stock."
                : runActions[definition.id]?.hint
            }
            onRun={runHandlers[definition.id]}
            runPending={
              (definition.id === "abandoned-cart" &&
                (cartRecoveryPending || supabaseRead.carts === "loading")) ||
              (definition.id === "vip-tagging" &&
                (vipTaggingPending || supabaseRead.customers === "loading")) ||
              (definition.id === "review-request" && supabaseRead.orders === "loading")
            }
            runBusyLabel={definition.id === "vip-tagging" ? "Evaluating…" : "Sending…"}
          />
        ))}
      </section>

      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-4 text-sm text-slate-600 shadow-sm">
        <p className="font-medium text-slate-900">VIP simulation</p>
        <p className="mt-1">
          Maria Santos already qualifies and is not tagged. Evaluate customers to tag her. To create
          another VIP event, simulate a near-threshold shopper crossing ₱15,000 spend.
        </p>
        <button
          type="button"
          onClick={simulateVipQualification}
          disabled={!automations["vip-tagging"]}
          className="mt-3 h-9 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Simulate VIP qualification
        </button>
      </div>
    </div>
  );
}
