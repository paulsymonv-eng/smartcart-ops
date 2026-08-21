import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  mapSupabaseActivityEvent,
  mapSupabaseOrder,
  mapSupabaseProduct,
  parseSupabaseAbandonedCart,
  parseSupabaseAutomationSetting,
  parseSupabaseCustomer,
  type SupabaseAbandonedCartRow,
  type SupabaseActivityEventRow,
  type SupabaseAutomationSettingRow,
  type SupabaseCustomerRow,
  type SupabaseOrderRow,
  type SupabaseProductRow,
} from "@/lib/supabase/mappers";
import type {
  AbandonedCart,
  ActivityLogEvent,
  AutomationId,
  CustomerRecord,
  InventoryProduct,
  OrderRecord,
} from "@/lib/types";

export type SupabaseWriteFailureKind = "privilege" | "rls" | "empty" | "mapping" | "other";

export type SupabaseWriteResult<T> =
  | { status: "ok"; data: T }
  | {
      status: "error";
      error: string;
      kind: SupabaseWriteFailureKind;
      code?: string;
      hint?: string;
      message?: string;
    };

export type ActivityEventInsertInput = {
  id: string;
  occurredAt: string;
  automationId: AutomationId;
  automationName: string;
  subject: string;
  trigger: string;
  result: string;
};

function classifyWriteError(message: string, code?: string): SupabaseWriteFailureKind {
  const haystack = `${code ?? ""} ${message}`.toLowerCase();

  if (haystack.includes("42501") || haystack.includes("permission denied")) {
    return "privilege";
  }

  if (
    haystack.includes("row-level security") ||
    haystack.includes("rls policy") ||
    haystack.includes("violates row-level security")
  ) {
    return "rls";
  }

  return "other";
}

function formatWriteError(
  action: string,
  table: string,
  message: string,
  kind: SupabaseWriteFailureKind,
  code?: string,
  hint?: string,
) {
  const detail = [code, message, hint].filter(Boolean).join(" — ");

  if (kind === "privilege") {
    return `Supabase privilege/GRANT blocked ${action} on ${table} (${detail}).`;
  }

  if (kind === "rls") {
    return `Supabase RLS blocked ${action} on ${table} (${detail}).`;
  }

  return `Could not ${action} ${table} (${detail}).`;
}

function unconfiguredError<T>(action: string): SupabaseWriteResult<T> {
  return {
    status: "error",
    error: `Supabase is not configured; cannot ${action}.`,
    kind: "other",
  };
}

export async function updateProductStock(
  productId: string,
  stock: number,
): Promise<SupabaseWriteResult<InventoryProduct>> {
  if (!isSupabaseConfigured()) {
    return unconfiguredError("update product stock");
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfiguredError("update product stock");
  }

  try {
    const { data, error } = await client
      .from("products")
      .update({ stock })
      .eq("id", productId)
      .select("id, name, sku, category, price, stock, threshold")
      .maybeSingle();

    if (error) {
      const kind = classifyWriteError(error.message, error.code);
      return {
        status: "error",
        error: formatWriteError("UPDATE", "products", error.message, kind, error.code, error.hint),
        kind,
        code: error.code,
        hint: error.hint,
        message: error.message,
      };
    }

    if (!data) {
      return {
        status: "error",
        error:
          "Product UPDATE returned no row. Anon may lack an RLS UPDATE policy on public.products, or the product id was not found.",
        kind: "empty",
      };
    }

    const product = mapSupabaseProduct(data as SupabaseProductRow);
    if (!product) {
      return {
        status: "error",
        error: "Product UPDATE succeeded but the returned row could not be mapped.",
        kind: "mapping",
      };
    }

    return { status: "ok", data: product };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyWriteError(message);
    return {
      status: "error",
      error: formatWriteError("UPDATE", "products", message, kind),
      kind,
      message,
    };
  }
}

export async function insertActivityEvent(
  input: ActivityEventInsertInput,
): Promise<SupabaseWriteResult<ActivityLogEvent>> {
  if (!isSupabaseConfigured()) {
    return unconfiguredError("insert activity event");
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfiguredError("insert activity event");
  }

  try {
    const { data, error } = await client
      .from("activity_events")
      .insert({
        id: input.id,
        occurred_at: input.occurredAt,
        automation_id: input.automationId,
        automation_name: input.automationName,
        subject: input.subject,
        trigger: input.trigger,
        result: input.result,
      })
      .select("id, occurred_at, automation_name, subject, trigger, result")
      .maybeSingle();

    if (error) {
      const kind = classifyWriteError(error.message, error.code);
      return {
        status: "error",
        error: formatWriteError(
          "INSERT",
          "activity_events",
          error.message,
          kind,
          error.code,
          error.hint,
        ),
        kind,
        code: error.code,
        hint: error.hint,
        message: error.message,
      };
    }

    if (!data) {
      return {
        status: "error",
        error:
          "Activity event INSERT returned no row. Anon may lack an RLS INSERT policy on public.activity_events.",
        kind: "empty",
      };
    }

    const event = mapSupabaseActivityEvent(data as SupabaseActivityEventRow);
    if (!event) {
      return {
        status: "error",
        error: "Activity event INSERT succeeded but the returned row could not be mapped.",
        kind: "mapping",
      };
    }

    return { status: "ok", data: event };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyWriteError(message);
    return {
      status: "error",
      error: formatWriteError("INSERT", "activity_events", message, kind),
      kind,
      message,
    };
  }
}

const ORDER_SELECT =
  "id, customer_name, email, product_name, quantity, order_date, total, payment_status, fulfillment_status, shipping_address, review_requested";

export type OrderFulfillmentPatch = {
  fulfillment_status: "shipped" | "delivered";
  review_requested?: boolean;
};

export async function updateOrderFulfillment(
  orderId: string,
  requiredCurrentStatus: "processing" | "shipped",
  patch: OrderFulfillmentPatch,
): Promise<SupabaseWriteResult<OrderRecord>> {
  if (!isSupabaseConfigured()) {
    return unconfiguredError("update order fulfillment");
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfiguredError("update order fulfillment");
  }

  try {
    const { data, error } = await client
      .from("orders")
      .update(patch)
      .eq("id", orderId)
      .eq("fulfillment_status", requiredCurrentStatus)
      .select(ORDER_SELECT)
      .maybeSingle();

    if (error) {
      const kind = classifyWriteError(error.message, error.code);
      return {
        status: "error",
        error: formatWriteError("UPDATE", "orders", error.message, kind, error.code, error.hint),
        kind,
        code: error.code,
        hint: error.hint,
        message: error.message,
      };
    }

    if (!data) {
      return {
        status: "error",
        error:
          "Order UPDATE returned no row. Anon may lack an RLS UPDATE policy on public.orders, the order was not found, or its fulfillment status no longer matches the required transition.",
        kind: "empty",
      };
    }

    const order = mapSupabaseOrder(data as SupabaseOrderRow);
    if (!order) {
      return {
        status: "error",
        error: "Order UPDATE succeeded but the returned row could not be mapped.",
        kind: "mapping",
      };
    }

    return { status: "ok", data: order };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyWriteError(message);
    return {
      status: "error",
      error: formatWriteError("UPDATE", "orders", message, kind),
      kind,
      message,
    };
  }
}

export async function updateAutomationSetting(
  automationId: AutomationId,
  enabled: boolean,
): Promise<SupabaseWriteResult<{ id: AutomationId; enabled: boolean }>> {
  if (!isSupabaseConfigured()) {
    return unconfiguredError("update automation setting");
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfiguredError("update automation setting");
  }

  try {
    const { data, error } = await client
      .from("automation_settings")
      .update({ enabled })
      .eq("id", automationId)
      .select("id, enabled")
      .maybeSingle();

    if (error) {
      const kind = classifyWriteError(error.message, error.code);
      return {
        status: "error",
        error: formatWriteError(
          "UPDATE",
          "automation_settings",
          error.message,
          kind,
          error.code,
          error.hint,
        ),
        kind,
        code: error.code,
        hint: error.hint,
        message: error.message,
      };
    }

    if (!data) {
      return {
        status: "error",
        error:
          "Automation setting UPDATE returned no row. Anon may lack an RLS UPDATE policy on public.automation_settings, or the automation id was not found.",
        kind: "empty",
      };
    }

    const setting = parseSupabaseAutomationSetting(data as SupabaseAutomationSettingRow);
    if (!setting) {
      return {
        status: "error",
        error: "Automation setting UPDATE succeeded but the returned row could not be mapped.",
        kind: "mapping",
      };
    }

    return { status: "ok", data: setting };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyWriteError(message);
    return {
      status: "error",
      error: formatWriteError("UPDATE", "automation_settings", message, kind),
      kind,
      message,
    };
  }
}

const ABANDONED_CART_SELECT =
  "id, customer_name, email, product_name, total, abandoned_at, recovered";

export async function updateAbandonedCartRecovered(
  cartId: string,
): Promise<SupabaseWriteResult<AbandonedCart>> {
  if (!isSupabaseConfigured()) {
    return unconfiguredError("update abandoned cart");
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfiguredError("update abandoned cart");
  }

  try {
    const { data, error } = await client
      .from("abandoned_carts")
      .update({ recovered: true })
      .eq("id", cartId)
      .eq("recovered", false)
      .select(ABANDONED_CART_SELECT)
      .maybeSingle();

    if (error) {
      const kind = classifyWriteError(error.message, error.code);
      return {
        status: "error",
        error: formatWriteError(
          "UPDATE",
          "abandoned_carts",
          error.message,
          kind,
          error.code,
          error.hint,
        ),
        kind,
        code: error.code,
        hint: error.hint,
        message: error.message,
      };
    }

    if (!data) {
      return {
        status: "error",
        error:
          "Abandoned cart UPDATE returned no row. Anon may lack an RLS UPDATE policy on public.abandoned_carts, the cart was not found, or it was already recovered.",
        kind: "empty",
      };
    }

    const parsed = parseSupabaseAbandonedCart(data as SupabaseAbandonedCartRow);
    if (!parsed.cart || parsed.cart.recovered !== true) {
      const details = parsed.failures.length > 0 ? ` ${parsed.failures.join("; ")}` : "";
      return {
        status: "error",
        error:
          parsed.cart === null
            ? `Abandoned cart UPDATE succeeded but the returned row could not be mapped.${details}`
            : "Abandoned cart UPDATE returned a row that was not recovered=true.",
        kind: "mapping",
      };
    }

    return { status: "ok", data: parsed.cart };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyWriteError(message);
    return {
      status: "error",
      error: formatWriteError("UPDATE", "abandoned_carts", message, kind),
      kind,
      message,
    };
  }
}

const CUSTOMER_VIP_SELECT = "id, name, email, location, order_count, total_spend, is_vip_tagged";

export async function updateCustomerVipTagged(
  customerId: string,
): Promise<SupabaseWriteResult<CustomerRecord>> {
  if (!isSupabaseConfigured()) {
    return unconfiguredError("update customer VIP tag");
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfiguredError("update customer VIP tag");
  }

  try {
    const { data, error } = await client
      .from("customers")
      .update({ is_vip_tagged: true })
      .eq("id", customerId)
      .eq("is_vip_tagged", false)
      .select(CUSTOMER_VIP_SELECT)
      .maybeSingle();

    if (error) {
      const kind = classifyWriteError(error.message, error.code);
      return {
        status: "error",
        error: formatWriteError(
          "UPDATE",
          "customers",
          error.message,
          kind,
          error.code,
          error.hint,
        ),
        kind,
        code: error.code,
        hint: error.hint,
        message: error.message,
      };
    }

    if (!data) {
      return {
        status: "error",
        error:
          "Customer UPDATE returned no row. Anon may lack an RLS UPDATE policy on public.customers, the customer was not found, or they were already VIP-tagged.",
        kind: "empty",
      };
    }

    const row = data as SupabaseCustomerRow;
    const parsed = parseSupabaseCustomer(row);
    if (!parsed.customer || row.is_vip_tagged !== true) {
      const details = parsed.failures.length > 0 ? ` ${parsed.failures.join("; ")}` : "";
      return {
        status: "error",
        error:
          parsed.customer === null
            ? `Customer UPDATE succeeded but the returned row could not be mapped.${details}`
            : "Customer UPDATE returned a row that was not is_vip_tagged=true.",
        kind: "mapping",
      };
    }

    return { status: "ok", data: parsed.customer };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyWriteError(message);
    return {
      status: "error",
      error: formatWriteError("UPDATE", "customers", message, kind),
      kind,
      message,
    };
  }
}
