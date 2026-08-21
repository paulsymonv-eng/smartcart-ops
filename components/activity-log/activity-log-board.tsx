"use client";

import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useOps } from "@/components/ops/ops-provider";
import { SupabaseStatusBanner } from "@/components/ops/supabase-status-banner";

export function ActivityLogBoard() {
  const { events, supabaseRead } = useOps();

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <Card className="min-w-0">
        <CardHeader>
          <div>
            <CardTitle>Activity Log</CardTitle>
            <CardDescription>
              Persisted automation events from inventory, orders, VIP tagging, and cart recovery
            </CardDescription>
            <div className="mt-1">
              <SupabaseStatusBanner
                label="activity events"
                status={supabaseRead.events}
                error={supabaseRead.eventsError}
              />
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {events.length} events
          </span>
        </CardHeader>
        <CardBody className="overflow-x-auto px-0 pb-0">
          <table className="min-w-[760px] w-full text-left text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Timestamp</th>
                <th className="px-5 py-2.5 font-medium">Automation</th>
                <th className="px-5 py-2.5 font-medium">Product</th>
                <th className="px-5 py-2.5 font-medium">Trigger</th>
                <th className="px-5 py-2.5 font-medium">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                    No automation events yet.
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 text-slate-500">{event.timestamp}</td>
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                      {event.automationName}
                    </td>
                    <td className="px-5 py-3 text-slate-800">{event.product}</td>
                    <td className="px-5 py-3 text-slate-600">{event.trigger}</td>
                    <td className="px-5 py-3 text-slate-800">{event.result}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}
