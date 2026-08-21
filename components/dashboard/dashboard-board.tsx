"use client";

import { useMemo } from "react";
import { LowStockAlerts } from "@/components/dashboard/low-stock-alerts";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { SalesOverview } from "@/components/dashboard/sales-overview";
import { StatCard } from "@/components/dashboard/stat-card";
import { useOps } from "@/components/ops/ops-provider";
import { SupabaseStatusBanner } from "@/components/ops/supabase-status-banner";
import {
  getDashboardKpiCards,
  getDashboardLowStockProducts,
  getRecentOrders,
} from "@/lib/dashboard-metrics";

export function DashboardBoard() {
  const { orders, products, events, supabaseRead } = useOps();

  const kpiCards = useMemo(() => getDashboardKpiCards(orders, events), [orders, events]);
  const recentOrders = useMemo(() => getRecentOrders(orders), [orders]);
  const lowStockProducts = useMemo(() => getDashboardLowStockProducts(products), [products]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="space-y-1">
        <SupabaseStatusBanner
          label="orders"
          status={supabaseRead.orders}
          error={supabaseRead.ordersError}
        />
        <SupabaseStatusBanner
          label="products"
          status={supabaseRead.products}
          error={supabaseRead.productsError}
        />
        <SupabaseStatusBanner
          label="activity events"
          status={supabaseRead.events}
          error={supabaseRead.eventsError}
        />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <StatCard key={card.id} card={card} />
        ))}
      </section>

      <SalesOverview />

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <RecentOrders orders={recentOrders} />
        </div>
        <LowStockAlerts products={lowStockProducts} />
      </section>
    </div>
  );
}
