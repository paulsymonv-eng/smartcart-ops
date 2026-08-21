import type { CustomerRecord, CustomerSegment, OrderRecord } from "@/lib/types";

export const VIP_SPEND_THRESHOLD = 15_000;
export const VIP_ORDER_THRESHOLD = 8;

export function isVipQualified(customer: CustomerRecord) {
  return customer.totalSpend >= VIP_SPEND_THRESHOLD || customer.orderCount >= VIP_ORDER_THRESHOLD;
}

export function isVipTagged(customer: CustomerRecord) {
  return customer.tags.includes("VIP");
}

export function getCustomerSegment(customer: CustomerRecord): CustomerSegment {
  if (isVipQualified(customer)) {
    return "vip";
  }

  if (customer.orderCount >= 2) {
    return "repeat";
  }

  return "new";
}

export function getCustomerSegmentCounts(customers: CustomerRecord[]) {
  const counts = {
    total: customers.length,
    new: 0,
    repeat: 0,
    vip: 0,
  };

  for (const customer of customers) {
    counts[getCustomerSegment(customer)] += 1;
  }

  return counts;
}

export function getCustomerOrders(orders: OrderRecord[], customer: CustomerRecord) {
  const email = customer.email.trim().toLowerCase();
  return orders.filter((order) => order.email.trim().toLowerCase() === email);
}
