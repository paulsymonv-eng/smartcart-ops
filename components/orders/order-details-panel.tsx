"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { FulfillmentStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { formatPeso } from "@/lib/format";
import type { OrderRecord } from "@/lib/types";

type OrderDetailsPanelProps = {
  order: OrderRecord;
  onClose: () => void;
};

export function OrderDetailsPanel({ order, onClose }: OrderDetailsPanelProps) {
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
        aria-label="Close order details"
        className="absolute inset-0 bg-slate-950/40"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="relative flex h-full w-full max-w-md flex-col bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
              Order details
            </p>
            <h2 id="order-details-title" className="mt-1 text-lg font-semibold text-slate-900">
              {order.id}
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
          <DetailRow label="Customer name" value={order.customer} />
          <DetailRow label="Email" value={order.email} />
          <DetailRow label="Product" value={order.product} />
          <DetailRow label="Quantity" value={String(order.quantity)} />
          <DetailRow label="Shipping address" value={order.shippingAddress} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Payment status
            </p>
            <div className="mt-1.5">
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Fulfillment status
            </p>
            <div className="mt-1.5">
              <FulfillmentStatusBadge status={order.fulfillmentStatus} />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Order total</p>
            <p className="text-xl font-semibold tracking-tight text-slate-900">
              {formatPeso(order.total)}
            </p>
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
