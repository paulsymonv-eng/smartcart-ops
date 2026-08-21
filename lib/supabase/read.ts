import { parseEventTimestampMs } from "@/lib/datetime";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  mapSupabaseActivityEvent,
  mapSupabaseProduct,
  parseSupabaseAbandonedCart,
  parseSupabaseAutomationSettings,
  parseSupabaseCustomer,
  parseSupabaseOrder,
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

export type SupabaseReadFailureKind = "privilege" | "empty" | "mapping" | "other";

export type SupabaseReadResult<T> =
  | { status: "ready"; data: T }
  | { status: "fallback"; error: string | null; kind: SupabaseReadFailureKind };

function unconfigured<T>(): SupabaseReadResult<T> {
  return {
    status: "fallback",
    error: "Supabase is not configured. Using local demo data.",
    kind: "other",
  };
}

function classifyPostgrestError(message: string, code?: string): SupabaseReadFailureKind {
  const haystack = `${code ?? ""} ${message}`.toLowerCase();

  if (haystack.includes("42501") || haystack.includes("permission denied")) {
    return "privilege";
  }

  if (haystack.includes("row-level security") || haystack.includes("rls policy")) {
    return "other";
  }

  return "other";
}

function formatReadError(
  table: string,
  message: string,
  kind: SupabaseReadFailureKind,
  code?: string,
  hint?: string,
) {
  const detail = [code, message, hint].filter(Boolean).join(" — ");

  if (kind === "privilege") {
    return `Supabase privilege/GRANT blocked SELECT on ${table} (${detail}). Using local demo data.`;
  }

  return `Could not load ${table} from Supabase (${detail}). Using local demo data.`;
}

function emptySelectError(table: string) {
  return `SELECT on public.${table} succeeded but returned 0 visible rows. The table may be empty, or RLS may be hiding rows. Using local demo data.`;
}

function mappingError(table: string, returned: number, mapped: number, details: string) {
  return `Supabase returned ${returned} ${table} row(s) but mapped ${mapped} (${details}). Using local demo data.`;
}

export async function fetchSupabaseProducts(): Promise<SupabaseReadResult<InventoryProduct[]>> {
  if (!isSupabaseConfigured()) {
    return unconfigured();
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfigured();
  }

  try {
    const { data, error } = await client
      .from("products")
      .select("id, name, sku, category, price, stock, threshold")
      .order("id", { ascending: true });

    if (error) {
      const kind = classifyPostgrestError(error.message, error.code);
      return {
        status: "fallback",
        error: formatReadError("products", error.message, kind, error.code, error.hint),
        kind,
      };
    }

    const rows = (data ?? []) as SupabaseProductRow[];
    if (rows.length === 0) {
      return { status: "fallback", error: emptySelectError("products"), kind: "empty" };
    }

    const products = rows
      .map(mapSupabaseProduct)
      .filter((product): product is InventoryProduct => product !== null);

    if (products.length === 0) {
      return {
        status: "fallback",
        error: mappingError("products", rows.length, 0, "no rows matched InventoryProduct"),
        kind: "mapping",
      };
    }

    return { status: "ready", data: products };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyPostgrestError(message);
    return { status: "fallback", error: formatReadError("products", message, kind), kind };
  }
}

export async function fetchSupabaseActivityEvents(): Promise<
  SupabaseReadResult<ActivityLogEvent[]>
> {
  if (!isSupabaseConfigured()) {
    return unconfigured();
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfigured();
  }

  try {
    const { data, error } = await client
      .from("activity_events")
      .select("id, occurred_at, automation_name, subject, trigger, result")
      .order("id", { ascending: true });

    if (error) {
      const kind = classifyPostgrestError(error.message, error.code);
      return {
        status: "fallback",
        error: formatReadError("activity_events", error.message, kind, error.code, error.hint),
        kind,
      };
    }

    const rows = (data ?? []) as SupabaseActivityEventRow[];
    if (rows.length === 0) {
      return { status: "fallback", error: emptySelectError("activity_events"), kind: "empty" };
    }

    const events = rows
      .map(mapSupabaseActivityEvent)
      .filter((event): event is ActivityLogEvent => event !== null)
      .sort((left, right) => {
        const delta = parseEventTimestampMs(right.timestamp) - parseEventTimestampMs(left.timestamp);
        if (delta !== 0) {
          return delta;
        }
        return right.id.localeCompare(left.id);
      });

    if (events.length === 0) {
      return {
        status: "fallback",
        error: mappingError("activity_events", rows.length, 0, "no rows matched ActivityLogEvent"),
        kind: "mapping",
      };
    }

    return { status: "ready", data: events };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyPostgrestError(message);
    return {
      status: "fallback",
      error: formatReadError("activity_events", message, kind),
      kind,
    };
  }
}

export async function fetchSupabaseOrders(): Promise<SupabaseReadResult<OrderRecord[]>> {
  if (!isSupabaseConfigured()) {
    return unconfigured();
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfigured();
  }

  try {
    const { data, error } = await client
      .from("orders")
      .select(
        "id, customer_name, email, product_name, quantity, order_date, total, payment_status, fulfillment_status, shipping_address, review_requested",
      )
      .order("id", { ascending: false });

    if (error) {
      const kind = classifyPostgrestError(error.message, error.code);
      return {
        status: "fallback",
        error: formatReadError("orders", error.message, kind, error.code, error.hint),
        kind,
      };
    }

    const rows = (data ?? []) as SupabaseOrderRow[];
    if (rows.length === 0) {
      return { status: "fallback", error: emptySelectError("orders"), kind: "empty" };
    }

    const parsed = rows.map((row) => parseSupabaseOrder(row));
    const orders = parsed
      .map((result) => result.order)
      .filter((order): order is OrderRecord => order !== null);

    if (orders.length === 0) {
      const details = parsed
        .slice(0, 3)
        .map((result, index) => `${rows[index]?.id ?? `(row ${index})`}: ${result.failures.join("; ")}`)
        .join(" | ");

      return {
        status: "fallback",
        error: mappingError("orders", rows.length, 0, details),
        kind: "mapping",
      };
    }

    return { status: "ready", data: orders };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyPostgrestError(message);
    return { status: "fallback", error: formatReadError("orders", message, kind), kind };
  }
}

export async function fetchSupabaseCustomers(): Promise<SupabaseReadResult<CustomerRecord[]>> {
  if (!isSupabaseConfigured()) {
    return unconfigured();
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfigured();
  }

  try {
    const { data, error } = await client
      .from("customers")
      .select("id, name, email, location, order_count, total_spend, is_vip_tagged")
      .order("id", { ascending: true });

    if (error) {
      const kind = classifyPostgrestError(error.message, error.code);
      return {
        status: "fallback",
        error: formatReadError("customers", error.message, kind, error.code, error.hint),
        kind,
      };
    }

    const rows = (data ?? []) as SupabaseCustomerRow[];
    if (rows.length === 0) {
      return { status: "fallback", error: emptySelectError("customers"), kind: "empty" };
    }

    const parsed = rows.map((row) => parseSupabaseCustomer(row));
    const customers = parsed
      .map((result) => result.customer)
      .filter((customer): customer is CustomerRecord => customer !== null);

    if (customers.length === 0) {
      const details = parsed
        .slice(0, 3)
        .map((result, index) => `${rows[index]?.id ?? `(row ${index})`}: ${result.failures.join("; ")}`)
        .join(" | ");

      return {
        status: "fallback",
        error: mappingError("customers", rows.length, 0, details),
        kind: "mapping",
      };
    }

    return { status: "ready", data: customers };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyPostgrestError(message);
    return { status: "fallback", error: formatReadError("customers", message, kind), kind };
  }
}

export async function fetchSupabaseAutomationSettings(): Promise<
  SupabaseReadResult<Record<AutomationId, boolean>>
> {
  if (!isSupabaseConfigured()) {
    return unconfigured();
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfigured();
  }

  try {
    const { data, error } = await client
      .from("automation_settings")
      .select("id, enabled")
      .order("id", { ascending: true });

    if (error) {
      const kind = classifyPostgrestError(error.message, error.code);
      return {
        status: "fallback",
        error: formatReadError(
          "automation_settings",
          error.message,
          kind,
          error.code,
          error.hint,
        ),
        kind,
      };
    }

    const rows = (data ?? []) as SupabaseAutomationSettingRow[];
    if (rows.length === 0) {
      return {
        status: "fallback",
        error: emptySelectError("automation_settings"),
        kind: "empty",
      };
    }

    const parsed = parseSupabaseAutomationSettings(rows);
    if (!parsed.settings) {
      return {
        status: "fallback",
        error: mappingError(
          "automation_settings",
          rows.length,
          0,
          parsed.failures.slice(0, 3).join(" | ") || "no rows matched AutomationId",
        ),
        kind: "mapping",
      };
    }

    return { status: "ready", data: parsed.settings };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyPostgrestError(message);
    return {
      status: "fallback",
      error: formatReadError("automation_settings", message, kind),
      kind,
    };
  }
}

export async function fetchSupabaseAbandonedCarts(): Promise<SupabaseReadResult<AbandonedCart[]>> {
  if (!isSupabaseConfigured()) {
    return unconfigured();
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return unconfigured();
  }

  try {
    const { data, error } = await client
      .from("abandoned_carts")
      .select("id, customer_name, email, product_name, total, abandoned_at, recovered")
      .order("id", { ascending: true });

    if (error) {
      const kind = classifyPostgrestError(error.message, error.code);
      return {
        status: "fallback",
        error: formatReadError("abandoned_carts", error.message, kind, error.code, error.hint),
        kind,
      };
    }

    const rows = (data ?? []) as SupabaseAbandonedCartRow[];
    if (rows.length === 0) {
      return { status: "fallback", error: emptySelectError("abandoned_carts"), kind: "empty" };
    }

    const parsed = rows.map((row) => parseSupabaseAbandonedCart(row));
    const carts = parsed
      .map((result) => result.cart)
      .filter((cart): cart is AbandonedCart => cart !== null);

    if (carts.length === 0) {
      const details = parsed
        .slice(0, 3)
        .map((result, index) => `${rows[index]?.id ?? `(row ${index})`}: ${result.failures.join("; ")}`)
        .join(" | ");

      return {
        status: "fallback",
        error: mappingError("abandoned_carts", rows.length, 0, details),
        kind: "mapping",
      };
    }

    return { status: "ready", data: carts };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const kind = classifyPostgrestError(message);
    return {
      status: "fallback",
      error: formatReadError("abandoned_carts", message, kind),
      kind,
    };
  }
}
