import { isVipQualified } from "@/lib/customer-segmentation";
import type { CustomerRecord, OrderRecord } from "@/lib/types";

export function normalizeCustomerEmail(email: string) {
  return email.trim().toLowerCase();
}

export function locationFromShippingAddress(address: string) {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  const last = parts[parts.length - 1] ?? address;
  return last.replace(/\s+\d{4}$/, "").trim();
}

function nextCustomerId(customers: CustomerRecord[]) {
  let max = 1000;

  for (const customer of customers) {
    const match = customer.id.match(/^CUS-(\d+)$/);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }

  return `CUS-${max + 1}`;
}

function createCustomerFromOrders(orders: OrderRecord[], id: string): CustomerRecord {
  const newest = orders[0];

  return {
    id,
    name: newest.customer,
    email: newest.email,
    location: locationFromShippingAddress(newest.shippingAddress),
    orderCount: orders.length,
    totalSpend: orders.reduce((sum, order) => sum + order.total, 0),
    tags: [],
  };
}

export function getOrdersByCustomerEmail(orders: OrderRecord[]) {
  const grouped = new Map<string, OrderRecord[]>();

  for (const order of orders) {
    const email = normalizeCustomerEmail(order.email);
    const current = grouped.get(email);
    if (current) {
      current.push(order);
    } else {
      grouped.set(email, [order]);
    }
  }

  return grouped;
}

/**
 * Builds the shared customer directory.
 * Existing records keep their lifetime orderCount/totalSpend.
 * Unique order emails without a customer row are added from visible orders only.
 */
export function reconcileCustomersWithOrders(
  customers: CustomerRecord[],
  orders: OrderRecord[],
): CustomerRecord[] {
  const directory = customers.map((customer) => ({
    ...customer,
    tags: [...customer.tags],
  }));
  const knownEmails = new Set(directory.map((customer) => normalizeCustomerEmail(customer.email)));
  const groupedOrders = getOrdersByCustomerEmail(orders);

  for (const [email, customerOrders] of groupedOrders) {
    if (knownEmails.has(email)) {
      continue;
    }

    directory.push(createCustomerFromOrders(customerOrders, nextCustomerId(directory)));
    knownEmails.add(email);
  }

  return directory;
}

export function applyOrderToCustomers(customers: CustomerRecord[], order: OrderRecord) {
  const email = normalizeCustomerEmail(order.email);
  const index = customers.findIndex(
    (customer) => normalizeCustomerEmail(customer.email) === email,
  );

  if (index === -1) {
    const created = createCustomerFromOrders([order], nextCustomerId(customers));
    return {
      customers: [...customers, created],
      customer: created,
      crossedVip: isVipQualified(created),
    };
  }

  const previous = customers[index];
  const next: CustomerRecord = {
    ...previous,
    name: previous.name || order.customer,
    orderCount: previous.orderCount + 1,
    totalSpend: previous.totalSpend + order.total,
  };
  const nextCustomers = customers.map((customer, customerIndex) =>
    customerIndex === index ? next : customer,
  );

  return {
    customers: nextCustomers,
    customer: next,
    crossedVip: !isVipQualified(previous) && isVipQualified(next),
  };
}
