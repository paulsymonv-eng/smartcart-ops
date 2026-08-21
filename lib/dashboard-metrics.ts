import { getAutomationRunCount } from "@/lib/automation-metrics";
import { isLowStock } from "@/lib/stock";
import type { ActivityLogEvent, InventoryProduct, KpiCard, OrderRecord } from "@/lib/types";

export const DASHBOARD_RECENT_ORDER_COUNT = 8;

export function isEligibleRevenueOrder(order: OrderRecord) {
  return order.paymentStatus === "paid" && order.fulfillmentStatus !== "cancelled";
}

export function getEligibleRevenueOrders(orders: OrderRecord[]) {
  return orders.filter(isEligibleRevenueOrder);
}

export function getOperationalRevenue(orders: OrderRecord[]) {
  return getEligibleRevenueOrders(orders).reduce((total, order) => total + order.total, 0);
}

export function getAverageOrderValue(orders: OrderRecord[]) {
  const eligible = getEligibleRevenueOrders(orders);
  if (eligible.length === 0) {
    return 0;
  }

  return getOperationalRevenue(orders) / eligible.length;
}

export function getRecoveryMessagesSent(events: ActivityLogEvent[]) {
  return getAutomationRunCount(events, "Abandoned Cart Recovery");
}

export function getRecentOrders(orders: OrderRecord[], limit = DASHBOARD_RECENT_ORDER_COUNT) {
  return orders.slice(0, limit);
}

export function getDashboardLowStockProducts(products: InventoryProduct[]) {
  return products.filter(isLowStock);
}

export function getDashboardKpiCards(
  orders: OrderRecord[],
  events: ActivityLogEvent[],
): KpiCard[] {
  return [
    {
      id: "revenue",
      label: "Total Revenue",
      value: getOperationalRevenue(orders),
      format: "currency",
      changeLabel: "Paid, non-cancelled orders",
    },
    {
      id: "orders",
      label: "Total Orders",
      value: orders.length,
      format: "number",
      changeLabel: "Current operational orders",
    },
    {
      id: "aov",
      label: "Average Order Value",
      value: getAverageOrderValue(orders),
      format: "currency",
      changeLabel: "Paid, non-cancelled orders",
    },
    {
      id: "recovered",
      label: "Recovery Messages Sent",
      value: getRecoveryMessagesSent(events),
      format: "number",
      changeLabel: "Abandoned Cart Recovery events",
    },
  ];
}
