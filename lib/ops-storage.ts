import { abandonedCarts as initialCarts } from "@/lib/abandoned-carts-data";
import { activityLogEvents } from "@/lib/activity-log-data";
import { defaultAutomationState } from "@/lib/automations-catalog";
import { reconcileCustomersWithOrders } from "@/lib/customer-directory";
import { customers as historicalCustomers } from "@/lib/customers-data";
import { inventoryProducts } from "@/lib/inventory-data";
import { orders as initialOrders } from "@/lib/orders-data";
import type {
  AbandonedCart,
  ActivityLogEvent,
  AutomationId,
  CustomerRecord,
  InventoryProduct,
  OrderRecord,
} from "@/lib/types";

export const OPS_STORAGE_KEY = "smartcart-ops-state-v1";

export type OpsSnapshot = {
  products: InventoryProduct[];
  events: ActivityLogEvent[];
  orders: OrderRecord[];
  customers: CustomerRecord[];
  carts: AbandonedCart[];
  automations: Record<AutomationId, boolean>;
};

export function createInitialOpsSnapshot(): OpsSnapshot {
  const orders = initialOrders.map((order) => ({ ...order }));
  const customers = reconcileCustomersWithOrders(
    historicalCustomers.map((customer) => ({ ...customer, tags: [...customer.tags] })),
    orders,
  );

  return {
    products: inventoryProducts.map((product) => ({ ...product })),
    events: [...activityLogEvents],
    orders,
    customers,
    carts: initialCarts.map((cart) => ({ ...cart })),
    automations: { ...defaultAutomationState },
  };
}

export function getNextEventSequence(events: ActivityLogEvent[]) {
  let max = activityLogEvents.length;

  for (const event of events) {
    const match = event.id.match(/^EVT-(\d+)$/);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }

  return max;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidSnapshot(value: unknown): value is OpsSnapshot {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.products) &&
    Array.isArray(value.events) &&
    Array.isArray(value.orders) &&
    Array.isArray(value.customers) &&
    Array.isArray(value.carts) &&
    isRecord(value.automations)
  );
}

function normalizeSnapshot(snapshot: OpsSnapshot): OpsSnapshot {
  return {
    ...snapshot,
    automations: {
      ...defaultAutomationState,
      ...snapshot.automations,
    },
    customers: reconcileCustomersWithOrders(snapshot.customers, snapshot.orders),
  };
}

export function loadOpsSnapshot(): OpsSnapshot | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(OPS_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValidSnapshot(parsed)) {
      return null;
    }

    return normalizeSnapshot(parsed);
  } catch {
    return null;
  }
}

export function saveOpsSnapshot(snapshot: OpsSnapshot) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(OPS_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota / private-mode failures.
  }
}

export function clearOpsSnapshot() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(OPS_STORAGE_KEY);
  } catch {
    // Ignore storage access failures.
  }
}

const listeners = new Set<() => void>();
const serverSnapshot = createInitialOpsSnapshot();
let snapshot = serverSnapshot;
let hasHydratedFromStorage = false;
let eventSequence = getNextEventSequence(serverSnapshot.events);
let supabaseWriteEpoch = { products: 0, events: 0, orders: 0, automations: 0, carts: 0, customers: 0 };

export function bumpSupabaseWriteEpoch(
  resource: "products" | "events" | "orders" | "automations" | "carts" | "customers",
) {
  supabaseWriteEpoch = {
    ...supabaseWriteEpoch,
    [resource]: supabaseWriteEpoch[resource] + 1,
  };
}

export function getSupabaseWriteEpoch() {
  return supabaseWriteEpoch;
}

function syncEventSequence(source: OpsSnapshot) {
  eventSequence = Math.max(eventSequence, getNextEventSequence(source.events));
}

function emitOpsSnapshot() {
  listeners.forEach((listener) => listener());
}

function hydrateOpsSnapshotFromStorage() {
  if (hasHydratedFromStorage) {
    return;
  }

  hasHydratedFromStorage = true;
  const saved = loadOpsSnapshot();
  if (saved) {
    snapshot = saved;
    eventSequence = getNextEventSequence(saved.events);
    saveOpsSnapshot(saved);
  }
}

export function subscribeOpsSnapshot(listener: () => void) {
  listeners.add(listener);
  hydrateOpsSnapshotFromStorage();
  return () => {
    listeners.delete(listener);
  };
}

export function getOpsSnapshot() {
  return snapshot;
}

export function getServerOpsSnapshot() {
  return serverSnapshot;
}

export function commitOpsSnapshot(next: OpsSnapshot) {
  snapshot = next;
  syncEventSequence(next);
  saveOpsSnapshot(next);
  emitOpsSnapshot();
}

export function applySupabaseReadState(partial: {
  products?: InventoryProduct[];
  events?: ActivityLogEvent[];
  orders?: OrderRecord[];
  customers?: CustomerRecord[];
  carts?: AbandonedCart[];
  automations?: Record<AutomationId, boolean>;
}) {
  snapshot = {
    ...snapshot,
    ...(partial.products ? { products: partial.products } : {}),
    ...(partial.events ? { events: partial.events } : {}),
    ...(partial.orders ? { orders: partial.orders } : {}),
    ...(partial.customers ? { customers: partial.customers } : {}),
    ...(partial.carts ? { carts: partial.carts } : {}),
    ...(partial.automations ? { automations: partial.automations } : {}),
  };

  if (partial.events) {
    eventSequence = getNextEventSequence(snapshot.events);
  }

  saveOpsSnapshot(snapshot);
  emitOpsSnapshot();
}

export function allocateOpsEventId() {
  syncEventSequence(snapshot);
  eventSequence += 1;
  return `EVT-${String(eventSequence).padStart(3, "0")}`;
}

export function resetOpsSnapshot() {
  clearOpsSnapshot();
  snapshot = createInitialOpsSnapshot();
  eventSequence = getNextEventSequence(snapshot.events);
  hasHydratedFromStorage = true;
  emitOpsSnapshot();
}
