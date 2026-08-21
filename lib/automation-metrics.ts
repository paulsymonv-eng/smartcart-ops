import { getTimestampDateKey, parseEventTimestampMs } from "@/lib/datetime";
import { automationCatalog } from "@/lib/automations-catalog";
import type { ActivityLogEvent, AutomationId } from "@/lib/types";

export function getEventsForAutomation(events: ActivityLogEvent[], name: string) {
  return events.filter((event) => event.automationName === name);
}

export function getAutomationRunCount(events: ActivityLogEvent[], name: string) {
  return getEventsForAutomation(events, name).length;
}

export function getLastTriggeredAt(events: ActivityLogEvent[], name: string) {
  const matches = getEventsForAutomation(events, name);
  if (matches.length === 0) {
    return "Never";
  }

  return matches.reduce((latest, event) =>
    parseEventTimestampMs(event.timestamp) >= parseEventTimestampMs(latest.timestamp)
      ? event
      : latest,
  ).timestamp;
}

export function getSuccessfulRunCount(events: ActivityLogEvent[]) {
  return events.filter((event) => !event.result.toLowerCase().includes("failed")).length;
}

export function getRunsTodayCount(events: ActivityLogEvent[], todayKey: string | null) {
  if (!todayKey) {
    return 0;
  }

  return events.filter((event) => getTimestampDateKey(event.timestamp) === todayKey).length;
}

export function getAutomationMetrics(
  events: ActivityLogEvent[],
  enabled: Record<AutomationId, boolean>,
  todayKey: string | null,
) {
  return {
    totalAutomations: automationCatalog.length,
    activeAutomations: automationCatalog.filter((item) => enabled[item.id]).length,
    runsToday: getRunsTodayCount(events, todayKey),
    successfulRuns: getSuccessfulRunCount(events),
  };
}
