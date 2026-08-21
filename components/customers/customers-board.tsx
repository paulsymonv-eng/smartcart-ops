"use client";

import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CustomerDetailsPanel } from "@/components/customers/customer-details-panel";
import { CustomerSummaryCard } from "@/components/customers/customer-summary-card";
import { CustomerSegmentBadge } from "@/components/ui/badge";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber, formatPeso } from "@/lib/format";
import {
  getCustomerOrders,
  getCustomerSegment,
  getCustomerSegmentCounts,
} from "@/lib/customer-segmentation";
import { useOps } from "@/components/ops/ops-provider";
import { SupabaseStatusBanner } from "@/components/ops/supabase-status-banner";
import type { CustomerRecord, CustomerSegment } from "@/lib/types";

type SegmentFilter = "all" | CustomerSegment;

function getResultLabel(filter: SegmentFilter, count: number) {
  if (filter === "new") {
    return count === 1 ? "Showing 1 new customer" : `Showing ${count} new customers`;
  }

  if (filter === "repeat") {
    return count === 1 ? "Showing 1 repeat customer" : `Showing ${count} repeat customers`;
  }

  if (filter === "vip") {
    return count === 1 ? "Showing 1 VIP customer" : `Showing ${count} VIP customers`;
  }

  return count === 1 ? "Showing 1 customer" : `Showing ${count} customers`;
}

export function CustomersBoard() {
  const {
    customers,
    orders,
    evaluateVipCustomers,
    supabaseRead,
    vipTaggingNotice,
    vipTaggingPending,
  } = useOps();
  const [query, setQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<SegmentFilter>("all");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  useEffect(() => {
    if (supabaseRead.configured && supabaseRead.customers === "loading") {
      return;
    }
    void evaluateVipCustomers();
  }, [evaluateVipCustomers, supabaseRead.configured, supabaseRead.customers]);

  const summary = useMemo(() => getCustomerSegmentCounts(customers), [customers]);

  const filteredCustomers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return customers.filter((customer) => {
      const segment = getCustomerSegment(customer);
      const matchesQuery =
        normalizedQuery.length === 0 ||
        customer.name.toLowerCase().includes(normalizedQuery) ||
        customer.email.toLowerCase().includes(normalizedQuery);
      const matchesSegment = segmentFilter === "all" || segment === segmentFilter;

      return matchesQuery && matchesSegment;
    });
  }, [customers, query, segmentFilter]);

  const selected = selectedCustomer
    ? (customers.find((customer) => customer.id === selectedCustomer.id) ?? null)
    : null;
  const selectedOrders = selected ? getCustomerOrders(orders, selected) : [];
  const selectedSegment = selected ? getCustomerSegment(selected) : null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CustomerSummaryCard
          id="total"
          label="Total Customers"
          value={summary.total}
          active={segmentFilter === "all"}
          onClick={() => setSegmentFilter("all")}
        />
        <CustomerSummaryCard
          id="new"
          label="New Customers"
          value={summary.new}
          active={segmentFilter === "new"}
          onClick={() => setSegmentFilter("new")}
        />
        <CustomerSummaryCard
          id="repeat"
          label="Repeat Customers"
          value={summary.repeat}
          active={segmentFilter === "repeat"}
          onClick={() => setSegmentFilter("repeat")}
        />
        <CustomerSummaryCard
          id="vip"
          label="VIP Customers"
          value={summary.vip}
          active={segmentFilter === "vip"}
          onClick={() => setSegmentFilter("vip")}
        />
      </section>

      <Card className="min-w-0">
        <CardHeader>
          <div>
            <CardTitle>Customers</CardTitle>
            <CardDescription>
              {getResultLabel(segmentFilter, filteredCustomers.length)}
            </CardDescription>
            <div className="mt-1">
              <SupabaseStatusBanner
                label="customers"
                status={supabaseRead.customers}
                error={supabaseRead.customersError}
              />
              {supabaseRead.customers === "ready" ? (
                <p className="mt-1 text-xs text-slate-500">
                  Evaluate Customers saves VIP tags to Supabase. Refreshing reloads
                  is_vip_tagged from the database.
                </p>
              ) : null}
              {vipTaggingPending ? (
                <p className="mt-1 text-xs text-slate-500" role="status">
                  Evaluating…
                </p>
              ) : null}
              {vipTaggingNotice ? (
                <p
                  className={`mt-1 text-xs ${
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
              placeholder="Search name or email"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none ring-teal-500/30 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2"
            />
          </label>
          <select
            value={segmentFilter}
            onChange={(event) => setSegmentFilter(event.target.value as SegmentFilter)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none ring-teal-500/30 focus:border-teal-500 focus:bg-white focus:ring-2"
            aria-label="Filter by segment"
          >
            <option value="all">All segments</option>
            <option value="new">New</option>
            <option value="repeat">Repeat</option>
            <option value="vip">VIP</option>
          </select>
        </div>
        <CardBody className="overflow-x-auto px-0 pb-0">
          <table className="min-w-[860px] w-full text-left text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Customer</th>
                <th className="px-5 py-2.5 font-medium">Email</th>
                <th className="px-5 py-2.5 font-medium">Total Orders</th>
                <th className="px-5 py-2.5 font-medium">Total Spend</th>
                <th className="px-5 py-2.5 font-medium">Last Order</th>
                <th className="px-5 py-2.5 font-medium">Segment</th>
                <th className="px-5 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    No customers match the current search or filters.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => {
                  const segment = getCustomerSegment(customer);
                  const recentOrders = getCustomerOrders(orders, customer);

                  return (
                    <tr key={customer.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-800">{customer.name}</div>
                        <div className="text-xs text-slate-500">{customer.location}</div>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{customer.email}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">
                        {formatNumber(customer.orderCount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                        {formatPeso(customer.totalSpend)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                        {recentOrders[0]?.date ?? "—"}
                      </td>
                      <td className="px-5 py-3">
                        <CustomerSegmentBadge segment={segment} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(customer)}
                          className="text-sm font-medium text-teal-700 hover:text-teal-800"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {selected && selectedSegment ? (
        <CustomerDetailsPanel
          customer={selected}
          segment={selectedSegment}
          lastOrderDate={selectedOrders[0]?.date ?? "—"}
          recentOrders={selectedOrders}
          onClose={() => setSelectedCustomer(null)}
        />
      ) : null}
    </div>
  );
}
