"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { OrderDetailsPanel } from "@/components/orders/order-details-panel";
import { OrderSummaryCard } from "@/components/orders/order-summary-card";
import { FulfillmentStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPeso } from "@/lib/format";
import { useOps } from "@/components/ops/ops-provider";
import { SupabaseStatusBanner } from "@/components/ops/supabase-status-banner";
import type { FulfillmentStatus, OrderRecord, PaymentStatus } from "@/lib/types";

type FulfillmentFilter = "all" | FulfillmentStatus;
type PaymentFilter = "all" | PaymentStatus;

function getResultLabel(filter: FulfillmentFilter, count: number) {
  if (filter === "processing") {
    return count === 1 ? "Showing 1 processing order" : `Showing ${count} processing orders`;
  }

  if (filter === "shipped") {
    return count === 1 ? "Showing 1 shipped order" : `Showing ${count} shipped orders`;
  }

  if (filter === "delivered") {
    return count === 1 ? "Showing 1 delivered order" : `Showing ${count} delivered orders`;
  }

  if (filter === "cancelled") {
    return count === 1 ? "Showing 1 cancelled order" : `Showing ${count} cancelled orders`;
  }

  return count === 1 ? "Showing 1 order" : `Showing ${count} orders`;
}

export function OrdersBoard() {
  const {
    orders,
    markOrderShipped,
    markOrderDelivered,
    supabaseRead,
    orderWriteNotice,
    orderWritePendingId,
  } = useOps();
  const [query, setQuery] = useState("");
  const [fulfillmentFilter, setFulfillmentFilter] = useState<FulfillmentFilter>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const summary = useMemo(
    () => ({
      total: orders.length,
      processing: orders.filter((order) => order.fulfillmentStatus === "processing").length,
      shipped: orders.filter((order) => order.fulfillmentStatus === "shipped").length,
      delivered: orders.filter((order) => order.fulfillmentStatus === "delivered").length,
      cancelled: orders.filter((order) => order.fulfillmentStatus === "cancelled").length,
    }),
    [orders],
  );

  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        order.id.toLowerCase().includes(normalizedQuery) ||
        order.customer.toLowerCase().includes(normalizedQuery);
      const matchesFulfillment =
        fulfillmentFilter === "all" || order.fulfillmentStatus === fulfillmentFilter;
      const matchesPayment =
        paymentFilter === "all" || order.paymentStatus === paymentFilter;

      return matchesQuery && matchesFulfillment && matchesPayment;
    });
  }, [orders, query, fulfillmentFilter, paymentFilter]);

  const selected = selectedOrder
    ? (orders.find((order) => order.id === selectedOrder.id) ?? null)
    : null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <OrderSummaryCard
          id="total"
          label="Total Orders"
          value={summary.total}
          active={fulfillmentFilter === "all"}
          onClick={() => setFulfillmentFilter("all")}
        />
        <OrderSummaryCard
          id="processing"
          label="Processing"
          value={summary.processing}
          active={fulfillmentFilter === "processing"}
          onClick={() => setFulfillmentFilter("processing")}
        />
        <OrderSummaryCard
          id="shipped"
          label="Shipped"
          value={summary.shipped}
          active={fulfillmentFilter === "shipped"}
          onClick={() => setFulfillmentFilter("shipped")}
        />
        <OrderSummaryCard
          id="delivered"
          label="Delivered"
          value={summary.delivered}
          active={fulfillmentFilter === "delivered"}
          onClick={() => setFulfillmentFilter("delivered")}
        />
        <OrderSummaryCard
          id="cancelled"
          label="Cancelled"
          value={summary.cancelled}
          active={fulfillmentFilter === "cancelled"}
          onClick={() => setFulfillmentFilter("cancelled")}
        />
      </section>

      <Card className="min-w-0">
        <CardHeader>
          <div>
            <CardTitle>Orders</CardTitle>
            <CardDescription>
              {getResultLabel(fulfillmentFilter, filteredOrders.length)}
            </CardDescription>
            <div className="mt-1">
              <SupabaseStatusBanner
                label="orders"
                status={supabaseRead.orders}
                error={supabaseRead.ordersError}
              />
              {orderWriteNotice ? (
                <p
                  className={`mt-1 text-xs ${
                    orderWriteNotice.tone === "success"
                      ? "text-teal-700"
                      : orderWriteNotice.tone === "warning"
                        ? "text-amber-700"
                        : "text-rose-700"
                  }`}
                  role="status"
                >
                  {orderWriteNotice.message}
                </p>
              ) : supabaseRead.orders === "ready" ? (
                <p className="mt-1 text-xs text-slate-500">
                  Fulfillment changes save to Supabase. Refreshing reloads the persisted order
                  status.
                </p>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 pb-4 sm:flex-row sm:flex-wrap">
          <label className="relative min-w-0 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search order ID or customer"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none ring-teal-500/30 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2"
            />
          </label>
          <select
            value={fulfillmentFilter}
            onChange={(event) =>
              setFulfillmentFilter(event.target.value as FulfillmentFilter)
            }
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none ring-teal-500/30 focus:border-teal-500 focus:bg-white focus:ring-2"
            aria-label="Filter by fulfillment status"
          >
            <option value="all">All fulfillment</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value as PaymentFilter)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none ring-teal-500/30 focus:border-teal-500 focus:bg-white focus:ring-2"
            aria-label="Filter by payment status"
          >
            <option value="all">All payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
        <CardBody className="overflow-x-auto px-0 pb-0">
          <table className="min-w-[860px] w-full text-left text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Order ID</th>
                <th className="px-5 py-2.5 font-medium">Customer</th>
                <th className="px-5 py-2.5 font-medium">Product</th>
                <th className="px-5 py-2.5 font-medium">Date</th>
                <th className="px-5 py-2.5 font-medium">Total</th>
                <th className="px-5 py-2.5 font-medium">Payment Status</th>
                <th className="px-5 py-2.5 font-medium">Fulfillment Status</th>
                <th className="px-5 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    No orders match the current search or filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                      {order.id}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-800">{order.customer}</div>
                      <div className="text-xs text-slate-500">{order.email}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{order.product}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-500">{order.date}</td>
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                      {formatPeso(order.total)}
                    </td>
                    <td className="px-5 py-3">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-5 py-3">
                      <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="text-sm font-medium text-teal-700 hover:text-teal-800"
                        >
                          View Details
                        </button>
                        {order.fulfillmentStatus === "processing" ? (
                          <button
                            type="button"
                            disabled={
                              Boolean(orderWritePendingId) || supabaseRead.orders === "loading"
                            }
                            onClick={() => void markOrderShipped(order.id)}
                            className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:text-slate-400"
                          >
                            {orderWritePendingId === order.id ? "Saving…" : "Mark as Shipped"}
                          </button>
                        ) : null}
                        {order.fulfillmentStatus === "shipped" ? (
                          <button
                            type="button"
                            disabled={
                              Boolean(orderWritePendingId) || supabaseRead.orders === "loading"
                            }
                            onClick={() => void markOrderDelivered(order.id)}
                            className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:text-slate-400"
                          >
                            {orderWritePendingId === order.id ? "Saving…" : "Mark as Delivered"}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {selected ? (
        <OrderDetailsPanel order={selected} onClose={() => setSelectedOrder(null)} />
      ) : null}
    </div>
  );
}
