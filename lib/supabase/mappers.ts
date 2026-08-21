import { defaultAutomationState } from "@/lib/automations-catalog";
import type {
  AbandonedCart,
  ActivityLogEvent,
  AutomationId,
  CustomerRecord,
  FulfillmentStatus,
  InventoryProduct,
  OrderRecord,
  PaymentStatus,
  ProductCategory,
} from "@/lib/types";

const productCategories: ProductCategory[] = [
  "Coffee",
  "Home",
  "Beauty",
  "Gadgets",
  "Food",
];

export type SupabaseProductRow = {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number | string;
  stock: number | string;
  threshold: number | string;
};

export type SupabaseActivityEventRow = {
  id: string;
  occurred_at: string;
  automation_name: string;
  subject: string;
  trigger: string;
  result: string;
};

export type SupabaseOrderRow = {
  id: string;
  customer_name: string;
  email: string;
  product_name: string;
  quantity: number | string;
  order_date: string;
  total: number | string;
  payment_status: string;
  fulfillment_status: string;
  shipping_address: string;
  review_requested?: boolean | null;
};

const paymentStatuses: PaymentStatus[] = ["paid", "pending", "refunded"];
const fulfillmentStatuses: FulfillmentStatus[] = [
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function asFiniteNumber(value: unknown) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function asCategory(value: string): ProductCategory | null {
  return productCategories.includes(value as ProductCategory)
    ? (value as ProductCategory)
    : null;
}

export function mapSupabaseProduct(row: SupabaseProductRow): InventoryProduct | null {
  const price = asFiniteNumber(row.price);
  const stock = asFiniteNumber(row.stock);
  const threshold = asFiniteNumber(row.threshold);
  const category = asCategory(row.category);

  if (
    !row.id ||
    !row.name ||
    !row.sku ||
    category === null ||
    price === null ||
    stock === null ||
    threshold === null
  ) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    category,
    price,
    stock,
    threshold,
  };
}

export function mapSupabaseActivityEvent(row: SupabaseActivityEventRow): ActivityLogEvent | null {
  if (
    !row.id ||
    !row.occurred_at ||
    !row.automation_name ||
    !row.subject ||
    !row.trigger ||
    !row.result
  ) {
    return null;
  }

  return {
    id: row.id,
    timestamp: row.occurred_at,
    automationName: row.automation_name,
    product: row.subject,
    trigger: row.trigger,
    result: row.result,
  };
}

function asPaymentStatus(value: unknown): PaymentStatus | null {
  return typeof value === "string" && paymentStatuses.includes(value as PaymentStatus)
    ? (value as PaymentStatus)
    : null;
}

function asFulfillmentStatus(value: unknown): FulfillmentStatus | null {
  return typeof value === "string" &&
    fulfillmentStatuses.includes(value as FulfillmentStatus)
    ? (value as FulfillmentStatus)
    : null;
}

function asRequiredText(value: unknown) {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

export type SupabaseOrderParseResult = {
  order: OrderRecord | null;
  failures: string[];
};

export function parseSupabaseOrder(row: SupabaseOrderRow): SupabaseOrderParseResult {
  const failures: string[] = [];
  const id = asRequiredText(row.id);
  const customer = asRequiredText(row.customer_name);
  const email = asRequiredText(row.email);
  const product = asRequiredText(row.product_name);
  const date = asRequiredText(row.order_date);
  const shippingAddress = asRequiredText(row.shipping_address);
  const quantity = asFiniteNumber(row.quantity);
  const total = asFiniteNumber(row.total);
  const paymentStatus = asPaymentStatus(row.payment_status);
  const fulfillmentStatus = asFulfillmentStatus(row.fulfillment_status);

  if (id === null) failures.push(`id=${JSON.stringify(row.id)}`);
  if (customer === null) failures.push(`customer_name=${JSON.stringify(row.customer_name)}`);
  if (email === null) failures.push(`email=${JSON.stringify(row.email)}`);
  if (product === null) failures.push(`product_name=${JSON.stringify(row.product_name)}`);
  if (date === null) failures.push(`order_date=${JSON.stringify(row.order_date)}`);
  if (shippingAddress === null) {
    failures.push(`shipping_address=${JSON.stringify(row.shipping_address)}`);
  }
  if (quantity === null) failures.push(`quantity=${JSON.stringify(row.quantity)}`);
  if (total === null) failures.push(`total=${JSON.stringify(row.total)}`);
  if (paymentStatus === null) {
    failures.push(
      `payment_status=${JSON.stringify(row.payment_status)} (allowed: paid|pending|refunded)`,
    );
  }
  if (fulfillmentStatus === null) {
    failures.push(
      `fulfillment_status=${JSON.stringify(row.fulfillment_status)} (allowed: processing|shipped|delivered|cancelled)`,
    );
  }

  if (
    failures.length > 0 ||
    id === null ||
    customer === null ||
    email === null ||
    product === null ||
    date === null ||
    shippingAddress === null ||
    quantity === null ||
    total === null ||
    paymentStatus === null ||
    fulfillmentStatus === null
  ) {
    return { order: null, failures };
  }

  return {
    order: {
      id,
      customer,
      email,
      product,
      quantity,
      date,
      total,
      paymentStatus,
      fulfillmentStatus,
      shippingAddress,
      reviewRequested: Boolean(row.review_requested),
    },
    failures: [],
  };
}

export function mapSupabaseOrder(row: SupabaseOrderRow): OrderRecord | null {
  return parseSupabaseOrder(row).order;
}

export type SupabaseCustomerRow = {
  id: string;
  name: string;
  email: string;
  location: string;
  order_count: number | string;
  total_spend: number | string;
  is_vip_tagged?: boolean | null;
};

export type SupabaseCustomerParseResult = {
  customer: CustomerRecord | null;
  failures: string[];
};

export function parseSupabaseCustomer(row: SupabaseCustomerRow): SupabaseCustomerParseResult {
  const failures: string[] = [];
  const id = asRequiredText(row.id);
  const name = asRequiredText(row.name);
  const email = asRequiredText(row.email);
  const location = asRequiredText(row.location);
  const orderCount = asFiniteNumber(row.order_count);
  const totalSpend = asFiniteNumber(row.total_spend);

  if (id === null) failures.push(`id=${JSON.stringify(row.id)}`);
  if (name === null) failures.push(`name=${JSON.stringify(row.name)}`);
  if (email === null) failures.push(`email=${JSON.stringify(row.email)}`);
  if (location === null) failures.push(`location=${JSON.stringify(row.location)}`);
  if (orderCount === null) failures.push(`order_count=${JSON.stringify(row.order_count)}`);
  if (totalSpend === null) failures.push(`total_spend=${JSON.stringify(row.total_spend)}`);

  if (
    failures.length > 0 ||
    id === null ||
    name === null ||
    email === null ||
    location === null ||
    orderCount === null ||
    totalSpend === null
  ) {
    return { customer: null, failures };
  }

  return {
    customer: {
      id,
      name,
      email,
      location,
      orderCount,
      totalSpend,
      tags: row.is_vip_tagged ? ["VIP"] : [],
    },
    failures: [],
  };
}

export type SupabaseAutomationSettingRow = {
  id: string;
  enabled: boolean | null;
};

const automationIds: AutomationId[] = [
  "low-stock",
  "out-of-stock",
  "vip-tagging",
  "abandoned-cart",
  "review-request",
];

function asAutomationId(value: unknown): AutomationId | null {
  return typeof value === "string" && automationIds.includes(value as AutomationId)
    ? (value as AutomationId)
    : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

export function parseSupabaseAutomationSetting(
  row: SupabaseAutomationSettingRow,
): { id: AutomationId; enabled: boolean } | null {
  const id = asAutomationId(row.id);
  const enabled = asBoolean(row.enabled);
  if (id === null || enabled === null) {
    return null;
  }
  return { id, enabled };
}

export function parseSupabaseAutomationSettings(rows: SupabaseAutomationSettingRow[]): {
  settings: Record<AutomationId, boolean> | null;
  mapped: number;
  failures: string[];
} {
  const settings: Record<AutomationId, boolean> = { ...defaultAutomationState };
  const failures: string[] = [];
  let mapped = 0;

  for (const row of rows) {
    const parsed = parseSupabaseAutomationSetting(row);

    if (parsed === null) {
      failures.push(
        `${JSON.stringify(row.id)}: id=${JSON.stringify(row.id)} enabled=${JSON.stringify(row.enabled)}`,
      );
      continue;
    }

    settings[parsed.id] = parsed.enabled;
    mapped += 1;
  }

  if (mapped === 0) {
    return { settings: null, mapped, failures };
  }

  return { settings, mapped, failures };
}

export type SupabaseAbandonedCartRow = {
  id: string;
  customer_name: string;
  email: string;
  product_name: string;
  total: number | string;
  abandoned_at: string;
  recovered?: boolean | null;
};

export type SupabaseAbandonedCartParseResult = {
  cart: AbandonedCart | null;
  failures: string[];
};

export function parseSupabaseAbandonedCart(
  row: SupabaseAbandonedCartRow,
): SupabaseAbandonedCartParseResult {
  const failures: string[] = [];
  const id = asRequiredText(row.id);
  const customer = asRequiredText(row.customer_name);
  const email = asRequiredText(row.email);
  const product = asRequiredText(row.product_name);
  const abandonedAt = asRequiredText(row.abandoned_at);
  const total = asFiniteNumber(row.total);

  if (id === null) failures.push(`id=${JSON.stringify(row.id)}`);
  if (customer === null) failures.push(`customer_name=${JSON.stringify(row.customer_name)}`);
  if (email === null) failures.push(`email=${JSON.stringify(row.email)}`);
  if (product === null) failures.push(`product_name=${JSON.stringify(row.product_name)}`);
  if (abandonedAt === null) failures.push(`abandoned_at=${JSON.stringify(row.abandoned_at)}`);
  if (total === null) failures.push(`total=${JSON.stringify(row.total)}`);

  if (
    failures.length > 0 ||
    id === null ||
    customer === null ||
    email === null ||
    product === null ||
    abandonedAt === null ||
    total === null
  ) {
    return { cart: null, failures };
  }

  return {
    cart: {
      id,
      customer,
      email,
      product,
      total,
      abandonedAt,
      recovered: Boolean(row.recovered),
    },
    failures: [],
  };
}
