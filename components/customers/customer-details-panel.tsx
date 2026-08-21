"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { CustomerSegmentBadge, FulfillmentStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { formatNumber, formatPeso } from "@/lib/format";
import type { CustomerRecord, CustomerSegment, OrderRecord } from "@/lib/types";

type CustomerDetailsPanelProps = {
  customer: CustomerRecord;
  segment: CustomerSegment;
  lastOrderDate: string;
  recentOrders: OrderRecord[];
  onClose: () => void;
};

export function CustomerDetailsPanel({
  customer,
  segment,
  lastOrderDate,
  recentOrders,
  onClose,
}: CustomerDetailsPanelProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close customer details"
        className="absolute inset-0 bg-slate-950/40"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-details-title"
        className="relative flex h-full w-full max-w-md flex-col bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
              Customer details
            </p>
            <h2 id="customer-details-title" className="mt-1 text-lg font-semibold text-slate-900">
              {customer.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <DetailRow label="Name" value={customer.name} />
          <DetailRow label="Email" value={customer.email} />
          <DetailRow label="Total orders" value={formatNumber(customer.orderCount)} />
          <DetailRow label="Total spend" value={formatPeso(customer.totalSpend)} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Segment</p>
            <div className="mt-1.5">
              <CustomerSegmentBadge segment={segment} />
            </div>
          </div>
          <DetailRow label="Last order date" value={lastOrderDate} />

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Recent orders
            </p>
            {recentOrders.length === 0 ? (
              <p className="mt-1.5 text-sm text-slate-500">No recent orders.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {recentOrders.map((order) => (
                  <li key={order.id} className="px-3 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{order.id}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{order.product}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{order.date}</p>
                      </div>
                      <p className="text-sm font-medium text-slate-900">{formatPeso(order.total)}</p>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}
