"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getAutomationIdByName } from "@/lib/automations-catalog";
import { isVipQualified, isVipTagged, VIP_SPEND_THRESHOLD } from "@/lib/customer-segmentation";
import {
  allocateOpsEventId,
  applySupabaseReadState,
  bumpSupabaseWriteEpoch,
  commitOpsSnapshot,
  getOpsSnapshot,
  getServerOpsSnapshot,
  getSupabaseWriteEpoch,
  resetOpsSnapshot,
  subscribeOpsSnapshot,
  type OpsSnapshot,
} from "@/lib/ops-storage";
import {
  applyStockChange,
  buildAutomationEvent,
  formatEventTimestamp,
} from "@/lib/stock-automation";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  fetchSupabaseAbandonedCarts,
  fetchSupabaseActivityEvents,
  fetchSupabaseAutomationSettings,
  fetchSupabaseCustomers,
  fetchSupabaseOrders,
  fetchSupabaseProducts,
  type SupabaseReadResult,
} from "@/lib/supabase/read";
import { insertActivityEvent, updateAbandonedCartRecovered, updateAutomationSetting, updateCustomerVipTagged, updateOrderFulfillment, updateProductStock } from "@/lib/supabase/write";
import type {
  AbandonedCart,
  ActivityLogEvent,
  AutomationId,
  CustomerRecord,
  InventoryProduct,
  OrderRecord,
  StockAdjustMode,
} from "@/lib/types";

export type AdjustStockResult =
  | { status: "success"; event: ActivityLogEvent | null }
  | { status: "stock-saved-log-failed"; error: string }
  | { status: "failed"; error: string };

export type StockWriteNotice = {
  tone: "success" | "warning" | "error";
  message: string;
};

export type FulfillmentWriteResult =
  | { status: "success"; event: ActivityLogEvent | null }
  | { status: "saved-log-failed"; error: string }
  | { status: "failed"; error: string };

export type AutomationToggleResult =
  | { status: "success" }
  | { status: "failed"; error: string };

export type CartRecoveryResult =
  | { status: "success"; recovered: number }
  | { status: "partial"; recovered: number; error: string }
  | { status: "failed"; error: string };

export type VipTaggingResult =
  | { status: "success"; tagged: number }
  | { status: "partial"; tagged: number; error: string }
  | { status: "failed"; error: string };

type SupabaseResourceStatus = "idle" | "loading" | "ready" | "fallback";

type SupabaseReadState = {
  configured: boolean;
  products: SupabaseResourceStatus;
  events: SupabaseResourceStatus;
  orders: SupabaseResourceStatus;
  customers: SupabaseResourceStatus;
  automations: SupabaseResourceStatus;
  carts: SupabaseResourceStatus;
  productsError: string | null;
  eventsError: string | null;
  ordersError: string | null;
  customersError: string | null;
  automationsError: string | null;
  cartsError: string | null;
  privilegeBlocked: boolean;
};

type OpsContextValue = {
  products: InventoryProduct[];
  events: ActivityLogEvent[];
  orders: OrderRecord[];
  customers: CustomerRecord[];
  carts: AbandonedCart[];
  automations: Record<AutomationId, boolean>;
  toastEvent: ActivityLogEvent | null;
  stockWriteNotice: StockWriteNotice | null;
  stockWritePending: boolean;
  orderWriteNotice: StockWriteNotice | null;
  orderWritePendingId: string | null;
  automationWriteNotice: StockWriteNotice | null;
  automationWritePendingId: AutomationId | null;
  cartRecoveryNotice: StockWriteNotice | null;
  cartRecoveryPending: boolean;
  vipTaggingNotice: StockWriteNotice | null;
  vipTaggingPending: boolean;
  supabaseRead: SupabaseReadState;
  adjustStock: (
    productId: string,
    mode: StockAdjustMode,
    amount: number,
  ) => Promise<AdjustStockResult>;
  toggleAutomation: (id: AutomationId) => Promise<AutomationToggleResult>;
  evaluateVipCustomers: () => Promise<VipTaggingResult>;
  simulateVipQualification: () => void;
  recoverAbandonedCarts: () => Promise<CartRecoveryResult>;
  markOrderShipped: (orderId: string) => Promise<FulfillmentWriteResult>;
  markOrderDelivered: (orderId: string) => Promise<FulfillmentWriteResult>;
  deliverNextQualifyingOrder: () => void;
  resetDemoData: () => void;
  dismissToast: () => void;
};

const OpsContext = createContext<OpsContextValue | null>(null);

function fallbackError<T>(result: SupabaseReadResult<T>) {
  return result.status === "fallback" ? result.error : null;
}

type OpsProviderProps = {
  children: ReactNode;
};

export function OpsProvider({ children }: OpsProviderProps) {
  const data = useSyncExternalStore(subscribeOpsSnapshot, getOpsSnapshot, getServerOpsSnapshot);
  const [toastEvent, setToastEvent] = useState<ActivityLogEvent | null>(null);
  const [stockWriteNotice, setStockWriteNotice] = useState<StockWriteNotice | null>(null);
  const [stockWritePending, setStockWritePending] = useState(false);
  const stockWritePendingRef = useRef(false);
  const [orderWriteNotice, setOrderWriteNotice] = useState<StockWriteNotice | null>(null);
  const [orderWritePendingId, setOrderWritePendingId] = useState<string | null>(null);
  const orderWritePendingRef = useRef(false);
  const [automationWriteNotice, setAutomationWriteNotice] = useState<StockWriteNotice | null>(null);
  const [automationWritePendingId, setAutomationWritePendingId] = useState<AutomationId | null>(
    null,
  );
  const automationWritePendingRef = useRef(false);
  const [cartRecoveryNotice, setCartRecoveryNotice] = useState<StockWriteNotice | null>(null);
  const [cartRecoveryPending, setCartRecoveryPending] = useState(false);
  const cartRecoveryPendingRef = useRef(false);
  const [vipTaggingNotice, setVipTaggingNotice] = useState<StockWriteNotice | null>(null);
  const [vipTaggingPending, setVipTaggingPending] = useState(false);
  const vipTaggingPendingRef = useRef(false);
  const configured = isSupabaseConfigured();
  const [syncNonce, setSyncNonce] = useState(0);
  const [supabaseRead, setSupabaseRead] = useState<SupabaseReadState>(() => ({
    configured,
    products: configured ? "loading" : "fallback",
    events: configured ? "loading" : "fallback",
    orders: configured ? "loading" : "fallback",
    customers: configured ? "loading" : "fallback",
    automations: configured ? "loading" : "fallback",
    carts: configured ? "loading" : "fallback",
    productsError: configured ? null : "Supabase is not configured. Using local demo data.",
    eventsError: configured ? null : "Supabase is not configured. Using local demo data.",
    ordersError: configured ? null : "Supabase is not configured. Using local demo data.",
    customersError: configured ? null : "Supabase is not configured. Using local demo data.",
    automationsError: configured ? null : "Supabase is not configured. Using local demo data.",
    cartsError: configured ? null : "Supabase is not configured. Using local demo data.",
    privilegeBlocked: false,
  }));

  useEffect(() => {
    if (!toastEvent) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setToastEvent((current) => (current?.id === toastEvent.id ? null : current));
    }, 4200);

    return () => window.clearTimeout(timeoutId);
  }, [toastEvent]);

  useEffect(() => {
    if (!stockWriteNotice || stockWriteNotice.tone === "error") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setStockWriteNotice((current) => (current === stockWriteNotice ? null : current));
    }, 5200);

    return () => window.clearTimeout(timeoutId);
  }, [stockWriteNotice]);

  useEffect(() => {
    if (!orderWriteNotice || orderWriteNotice.tone === "error") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setOrderWriteNotice((current) => (current === orderWriteNotice ? null : current));
    }, 5200);

    return () => window.clearTimeout(timeoutId);
  }, [orderWriteNotice]);

  useEffect(() => {
    if (!automationWriteNotice || automationWriteNotice.tone === "error") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setAutomationWriteNotice((current) =>
        current === automationWriteNotice ? null : current,
      );
    }, 5200);

    return () => window.clearTimeout(timeoutId);
  }, [automationWriteNotice]);

  useEffect(() => {
    if (!cartRecoveryNotice || cartRecoveryNotice.tone === "error") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setCartRecoveryNotice((current) => (current === cartRecoveryNotice ? null : current));
    }, 5200);

    return () => window.clearTimeout(timeoutId);
  }, [cartRecoveryNotice]);

  useEffect(() => {
    if (!vipTaggingNotice || vipTaggingNotice.tone === "error") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setVipTaggingNotice((current) => (current === vipTaggingNotice ? null : current));
    }, 5200);

    return () => window.clearTimeout(timeoutId);
  }, [vipTaggingNotice]);

  useEffect(() => {
    if (!configured) {
      return;
    }

    let cancelled = false;
    const epoch = getSupabaseWriteEpoch();

    Promise.all([
      fetchSupabaseProducts(),
      fetchSupabaseActivityEvents(),
      fetchSupabaseOrders(),
      fetchSupabaseCustomers(),
      fetchSupabaseAutomationSettings(),
      fetchSupabaseAbandonedCarts(),
    ]).then(
      ([
        productsResult,
        eventsResult,
        ordersResult,
        customersResult,
        automationsResult,
        cartsResult,
      ]) => {
        if (cancelled) {
          return;
        }

        const currentEpoch = getSupabaseWriteEpoch();
        const overlay = {
          ...(productsResult.status === "ready" && epoch.products === currentEpoch.products
            ? { products: productsResult.data }
            : {}),
          ...(eventsResult.status === "ready" && epoch.events === currentEpoch.events
            ? { events: eventsResult.data }
            : {}),
          ...(ordersResult.status === "ready" && epoch.orders === currentEpoch.orders
            ? { orders: ordersResult.data }
            : {}),
          ...(customersResult.status === "ready" && epoch.customers === currentEpoch.customers
            ? { customers: customersResult.data }
            : {}),
          ...(automationsResult.status === "ready" &&
          epoch.automations === currentEpoch.automations
            ? { automations: automationsResult.data }
            : {}),
          ...(cartsResult.status === "ready" && epoch.carts === currentEpoch.carts
            ? { carts: cartsResult.data }
            : {}),
        };

        if (Object.keys(overlay).length > 0) {
          applySupabaseReadState(overlay);
        }

        const results: SupabaseReadResult<unknown>[] = [
          productsResult,
          eventsResult,
          ordersResult,
          customersResult,
          automationsResult,
          cartsResult,
        ];

        setSupabaseRead({
          configured: true,
          products: productsResult.status,
          events: eventsResult.status,
          orders: ordersResult.status,
          customers: customersResult.status,
          automations: automationsResult.status,
          carts: cartsResult.status,
          productsError: fallbackError(productsResult),
          eventsError: fallbackError(eventsResult),
          ordersError: fallbackError(ordersResult),
          customersError: fallbackError(customersResult),
          automationsError: fallbackError(automationsResult),
          cartsError: fallbackError(cartsResult),
          privilegeBlocked: results.some(
            (result) => result.status === "fallback" && result.kind === "privilege",
          ),
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [configured, syncNonce]);

  const nextEventId = useCallback(() => allocateOpsEventId(), []);

  const commit = useCallback((nextData: OpsSnapshot, event: ActivityLogEvent | null) => {
    commitOpsSnapshot(nextData);
    if (event) {
      setToastEvent(event);
    }
  }, []);

  const adjustStock = useCallback(
    async (productId: string, mode: StockAdjustMode, amount: number): Promise<AdjustStockResult> => {
      const quantity = Math.floor(amount);
      if (!Number.isFinite(quantity) || quantity < 0) {
        return { status: "failed", error: "Enter a valid quantity." };
      }
      if (mode !== "set" && quantity === 0) {
        return { status: "failed", error: "Enter a quantity greater than zero." };
      }
      if (stockWritePendingRef.current) {
        return { status: "failed", error: "A stock update is already in progress." };
      }
      if (configured && supabaseRead.products === "loading") {
        return { status: "failed", error: "Products are still loading from Supabase." };
      }

      const current = getOpsSnapshot();
      const product = current.products.find((item) => item.id === productId);
      if (!product) {
        return { status: "failed", error: "Product not found." };
      }

      const nextStock = applyStockChange(product.stock, mode, quantity);
      const candidate = buildAutomationEvent({
        id: "pending",
        timestamp: formatEventTimestamp(new Date()),
        product,
        previousStock: product.stock,
        nextStock,
      });
      const automationId = candidate ? getAutomationIdByName(candidate.automationName) : null;
      const shouldLog =
        Boolean(candidate && automationId && current.automations[automationId]);

      const applyLocalStock = (savedProduct: InventoryProduct, event: ActivityLogEvent | null) => {
        const latest = getOpsSnapshot();
        const products = latest.products.map((item) =>
          item.id === savedProduct.id ? savedProduct : item,
        );
        const events = event ? [event, ...latest.events] : latest.events;
        commit({ ...latest, products, events }, event);
      };

      if (!configured) {
        const localProduct = { ...product, stock: nextStock };
        const event =
          shouldLog && candidate ? { ...candidate, id: nextEventId() } : null;
        applyLocalStock(localProduct, event);
        setStockWriteNotice({
          tone: "success",
          message: event
            ? `Stock updated locally. ${event.automationName} logged.`
            : "Stock updated locally.",
        });
        return { status: "success", event };
      }

      setStockWritePending(true);
      stockWritePendingRef.current = true;
      setStockWriteNotice(null);

      try {
        const updateResult = await updateProductStock(productId, nextStock);
        if (updateResult.status !== "ok") {
          setStockWriteNotice({ tone: "error", message: updateResult.error });
          return { status: "failed", error: updateResult.error };
        }

        bumpSupabaseWriteEpoch("products");
        applyLocalStock(updateResult.data, null);

        if (!shouldLog || !candidate || !automationId) {
          setStockWriteNotice({
            tone: "success",
            message: `Stock saved to Supabase (${updateResult.data.stock}).`,
          });
          return { status: "success", event: null };
        }

        const eventId = nextEventId();
        const insertResult = await insertActivityEvent({
          id: eventId,
          occurredAt: candidate.timestamp,
          automationId,
          automationName: candidate.automationName,
          subject: candidate.product,
          trigger: candidate.trigger,
          result: candidate.result,
        });

        if (insertResult.status !== "ok") {
          const error = `Stock saved to Supabase, but activity logging failed. ${insertResult.error}`;
          setStockWriteNotice({ tone: "warning", message: error });
          return { status: "stock-saved-log-failed", error };
        }

        bumpSupabaseWriteEpoch("events");
        applyLocalStock(updateResult.data, insertResult.data);
        setStockWriteNotice({
          tone: "success",
          message: `Stock saved to Supabase. ${insertResult.data.automationName} logged.`,
        });
        return { status: "success", event: insertResult.data };
      } finally {
        stockWritePendingRef.current = false;
        setStockWritePending(false);
      }
    },
    [commit, configured, nextEventId, supabaseRead.products],
  );

  const tagVipCustomer = useCallback(
    (customer: CustomerRecord, trigger: string) => {
      const event: ActivityLogEvent = {
        id: nextEventId(),
        timestamp: formatEventTimestamp(new Date()),
        automationName: "VIP Customer Tagging",
        product: customer.name,
        trigger,
        result: "Customer tagged as VIP",
      };

      return {
        customer: { ...customer, tags: [...customer.tags, "VIP"] },
        event,
      };
    },
    [nextEventId],
  );

  const evaluateVipCustomers = useCallback(async (): Promise<VipTaggingResult> => {
    if (vipTaggingPendingRef.current) {
      return { status: "failed", error: "VIP evaluation is already in progress." };
    }
    if (configured && supabaseRead.customers === "loading") {
      return { status: "failed", error: "Customers are still loading from Supabase." };
    }

    const current = getOpsSnapshot();
    if (!current.automations["vip-tagging"]) {
      return { status: "failed", error: "VIP Customer Tagging is disabled." };
    }

    const candidates = current.customers.filter(
      (customer) => isVipQualified(customer) && !isVipTagged(customer),
    );
    if (candidates.length === 0) {
      setVipTaggingNotice({
        tone: "success",
        message: "No qualifying untagged customers to process.",
      });
      return { status: "success", tagged: 0 };
    }

    const applyLocalCustomer = (
      savedCustomer: CustomerRecord,
      event: ActivityLogEvent | null,
      showToast: boolean,
    ) => {
      const latest = getOpsSnapshot();
      const customers = latest.customers.map((item) =>
        item.id === savedCustomer.id ? savedCustomer : item,
      );
      const events = event ? [event, ...latest.events] : latest.events;
      commit({ ...latest, customers, events }, showToast ? event : null);
    };

    if (!configured) {
      const created: ActivityLogEvent[] = [];
      const customers = current.customers.map((customer) => {
        if (!isVipQualified(customer) || isVipTagged(customer)) {
          return customer;
        }

        const tagged = tagVipCustomer(
          customer,
          "Customer reached VIP spend or order threshold",
        );
        created.push(tagged.event);
        return tagged.customer;
      });
      commit({ ...current, customers, events: [...created, ...current.events] }, created[0] ?? null);
      setVipTaggingNotice({
        tone: "success",
        message: `Tagged ${created.length} customer(s) as VIP locally.`,
      });
      return { status: "success", tagged: created.length };
    }

    vipTaggingPendingRef.current = true;
    setVipTaggingPending(true);
    setVipTaggingNotice(null);

    try {
      const errors: string[] = [];
      let tagged = 0;
      let toasted = false;

      for (const customer of candidates) {
        const updateResult = await updateCustomerVipTagged(customer.id);
        if (updateResult.status !== "ok") {
          errors.push(`${customer.id}: ${updateResult.error}`);
          continue;
        }

        bumpSupabaseWriteEpoch("customers");
        tagged += 1;
        applyLocalCustomer(updateResult.data, null, false);

        const insertResult = await insertActivityEvent({
          id: nextEventId(),
          occurredAt: formatEventTimestamp(new Date()),
          automationId: "vip-tagging",
          automationName: "VIP Customer Tagging",
          subject: customer.name,
          trigger: "Customer reached VIP spend or order threshold",
          result: "Customer tagged as VIP",
        });

        if (insertResult.status !== "ok") {
          errors.push(
            `${customer.id}: VIP tag saved but activity logging failed. ${insertResult.error}`,
          );
          continue;
        }

        bumpSupabaseWriteEpoch("events");
        applyLocalCustomer(updateResult.data, insertResult.data, !toasted);
        toasted = true;
      }

      if (tagged === 0) {
        const error = errors[0] ?? "Could not tag any customers as VIP.";
        setVipTaggingNotice({ tone: "error", message: error });
        return { status: "failed", error };
      }

      if (errors.length > 0) {
        const error = `Tagged ${tagged} customer(s) as VIP. ${errors.join(" ")}`;
        setVipTaggingNotice({ tone: "warning", message: error });
        return { status: "partial", tagged, error };
      }

      setVipTaggingNotice({
        tone: "success",
        message: `Tagged ${tagged} customer(s) as VIP in Supabase.`,
      });
      return { status: "success", tagged };
    } finally {
      vipTaggingPendingRef.current = false;
      setVipTaggingPending(false);
    }
  }, [commit, configured, nextEventId, supabaseRead.customers, tagVipCustomer]);

  const toggleAutomation = useCallback(
    async (id: AutomationId): Promise<AutomationToggleResult> => {
      if (automationWritePendingRef.current) {
        return { status: "failed", error: "An automation update is already in progress." };
      }
      if (configured && supabaseRead.automations === "loading") {
        return { status: "failed", error: "Automation settings are still loading from Supabase." };
      }

      const current = getOpsSnapshot();
      const nextEnabled = !current.automations[id];
      const enablingVip = id === "vip-tagging" && nextEnabled;

      const applyLocalSetting = (automationId: AutomationId, enabled: boolean) => {
        const latest = getOpsSnapshot();
        commit(
          {
            ...latest,
            automations: {
              ...latest.automations,
              [automationId]: enabled,
            },
          },
          null,
        );
      };

      if (!configured) {
        applyLocalSetting(id, nextEnabled);
        if (enablingVip) {
          void evaluateVipCustomers();
        }
        setAutomationWriteNotice({
          tone: "success",
          message: `${id} ${nextEnabled ? "enabled" : "disabled"} locally.`,
        });
        return { status: "success" };
      }

      automationWritePendingRef.current = true;
      setAutomationWritePendingId(id);
      setAutomationWriteNotice(null);

      try {
        const updateResult = await updateAutomationSetting(id, nextEnabled);
        if (updateResult.status !== "ok") {
          setAutomationWriteNotice({ tone: "error", message: updateResult.error });
          return { status: "failed", error: updateResult.error };
        }

        bumpSupabaseWriteEpoch("automations");
        applyLocalSetting(updateResult.data.id, updateResult.data.enabled);
        if (enablingVip && updateResult.data.enabled) {
          void evaluateVipCustomers();
        }
        setAutomationWriteNotice({
          tone: "success",
          message: `${updateResult.data.id} ${updateResult.data.enabled ? "enabled" : "disabled"} in Supabase.`,
        });
        return { status: "success" };
      } finally {
        automationWritePendingRef.current = false;
        setAutomationWritePendingId(null);
      }
    },
    [commit, configured, evaluateVipCustomers, supabaseRead.automations],
  );

  const simulateVipQualification = useCallback(() => {
    const current = getOpsSnapshot();
    const candidate = current.customers.find(
      (customer) => !isVipTagged(customer) && !isVipQualified(customer),
    );

    if (!candidate) {
      void evaluateVipCustomers();
      return;
    }

    const qualified: CustomerRecord = {
      ...candidate,
      totalSpend: Math.max(candidate.totalSpend, VIP_SPEND_THRESHOLD),
    };

    if (!current.automations["vip-tagging"]) {
      const customers = current.customers.map((customer) =>
        customer.id === candidate.id ? qualified : customer,
      );
      commit({ ...current, customers }, null);
      return;
    }

    const tagged = tagVipCustomer(
      qualified,
      "Customer reached VIP spend or order threshold",
    );
    const customers = current.customers.map((customer) =>
      customer.id === candidate.id ? tagged.customer : customer,
    );

    commit({ ...current, customers, events: [tagged.event, ...current.events] }, tagged.event);
  }, [commit, evaluateVipCustomers, tagVipCustomer]);

  const recoverAbandonedCarts = useCallback(async (): Promise<CartRecoveryResult> => {
    if (cartRecoveryPendingRef.current) {
      return { status: "failed", error: "Recovery is already in progress." };
    }
    if (configured && supabaseRead.carts === "loading") {
      return { status: "failed", error: "Abandoned carts are still loading from Supabase." };
    }

    const current = getOpsSnapshot();
    if (!current.automations["abandoned-cart"]) {
      return { status: "failed", error: "Abandoned Cart Recovery is disabled." };
    }

    const candidates = current.carts.filter((cart) => !cart.recovered);
    if (candidates.length === 0) {
      setCartRecoveryNotice({
        tone: "success",
        message: "No unrecovered carts to process.",
      });
      return { status: "success", recovered: 0 };
    }

    const applyLocalCart = (
      savedCart: AbandonedCart,
      event: ActivityLogEvent | null,
      showToast: boolean,
    ) => {
      const latest = getOpsSnapshot();
      const carts = latest.carts.map((item) => (item.id === savedCart.id ? savedCart : item));
      const events = event ? [event, ...latest.events] : latest.events;
      commit({ ...latest, carts, events }, showToast ? event : null);
    };

    if (!configured) {
      const created: ActivityLogEvent[] = [];
      const carts = current.carts.map((cart) => {
        if (cart.recovered) {
          return cart;
        }
        created.push({
          id: nextEventId(),
          timestamp: formatEventTimestamp(new Date()),
          automationName: "Abandoned Cart Recovery",
          product: `${cart.id} · ${cart.product}`,
          trigger: "Mock cart remained abandoned",
          result: "Recovery message sent",
        });
        return { ...cart, recovered: true };
      });
      commit({ ...current, carts, events: [...created, ...current.events] }, created[0] ?? null);
      setCartRecoveryNotice({
        tone: "success",
        message: `Recovered ${created.length} cart(s) locally.`,
      });
      return { status: "success", recovered: created.length };
    }

    cartRecoveryPendingRef.current = true;
    setCartRecoveryPending(true);
    setCartRecoveryNotice(null);

    try {
      const errors: string[] = [];
      let recovered = 0;
      let toasted = false;

      for (const cart of candidates) {
        const updateResult = await updateAbandonedCartRecovered(cart.id);
        if (updateResult.status !== "ok") {
          errors.push(`${cart.id}: ${updateResult.error}`);
          continue;
        }

        bumpSupabaseWriteEpoch("carts");
        recovered += 1;
        applyLocalCart(updateResult.data, null, false);

        const insertResult = await insertActivityEvent({
          id: nextEventId(),
          occurredAt: formatEventTimestamp(new Date()),
          automationId: "abandoned-cart",
          automationName: "Abandoned Cart Recovery",
          subject: `${cart.id} · ${cart.product}`,
          trigger: "Mock cart remained abandoned",
          result: "Recovery message sent",
        });

        if (insertResult.status !== "ok") {
          errors.push(
            `${cart.id}: recovery saved but activity logging failed. ${insertResult.error}`,
          );
          continue;
        }

        bumpSupabaseWriteEpoch("events");
        applyLocalCart(updateResult.data, insertResult.data, !toasted);
        toasted = true;
      }

      if (recovered === 0) {
        const error = errors[0] ?? "Could not recover any carts.";
        setCartRecoveryNotice({ tone: "error", message: error });
        return { status: "failed", error };
      }

      if (errors.length > 0) {
        const error = `Recovered ${recovered} cart(s). ${errors.join(" ")}`;
        setCartRecoveryNotice({ tone: "warning", message: error });
        return { status: "partial", recovered, error };
      }

      setCartRecoveryNotice({
        tone: "success",
        message: `Recovered ${recovered} cart(s) in Supabase.`,
      });
      return { status: "success", recovered };
    } finally {
      cartRecoveryPendingRef.current = false;
      setCartRecoveryPending(false);
    }
  }, [commit, configured, nextEventId, supabaseRead.carts]);

  const applyLocalOrder = useCallback(
    (savedOrder: OrderRecord, event: ActivityLogEvent | null) => {
      const latest = getOpsSnapshot();
      const orders = latest.orders.map((item) => (item.id === savedOrder.id ? savedOrder : item));
      const events = event ? [event, ...latest.events] : latest.events;
      commit({ ...latest, orders, events }, event);
    },
    [commit],
  );

  const markOrderShipped = useCallback(
    async (orderId: string): Promise<FulfillmentWriteResult> => {
      if (orderWritePendingRef.current) {
        return { status: "failed", error: "An order update is already in progress." };
      }
      if (configured && supabaseRead.orders === "loading") {
        return { status: "failed", error: "Orders are still loading from Supabase." };
      }

      const current = getOpsSnapshot();
      const order = current.orders.find((item) => item.id === orderId);
      if (!order) {
        return { status: "failed", error: "Order not found." };
      }
      if (order.fulfillmentStatus !== "processing") {
        return {
          status: "failed",
          error: `Cannot mark as shipped from ${order.fulfillmentStatus}. Only processing orders can be shipped.`,
        };
      }

      const shipped: OrderRecord = { ...order, fulfillmentStatus: "shipped" };

      if (!configured) {
        applyLocalOrder(shipped, null);
        setOrderWriteNotice({ tone: "success", message: "Order marked as shipped locally." });
        return { status: "success", event: null };
      }

      orderWritePendingRef.current = true;
      setOrderWritePendingId(orderId);
      setOrderWriteNotice(null);

      try {
        const updateResult = await updateOrderFulfillment(orderId, "processing", {
          fulfillment_status: "shipped",
        });
        if (updateResult.status !== "ok") {
          setOrderWriteNotice({ tone: "error", message: updateResult.error });
          return { status: "failed", error: updateResult.error };
        }

        bumpSupabaseWriteEpoch("orders");
        applyLocalOrder(updateResult.data, null);
        setOrderWriteNotice({
          tone: "success",
          message: `${updateResult.data.id} saved as shipped.`,
        });
        return { status: "success", event: null };
      } finally {
        orderWritePendingRef.current = false;
        setOrderWritePendingId(null);
      }
    },
    [applyLocalOrder, configured, supabaseRead.orders],
  );

  const markOrderDelivered = useCallback(
    async (orderId: string): Promise<FulfillmentWriteResult> => {
      if (orderWritePendingRef.current) {
        return { status: "failed", error: "An order update is already in progress." };
      }
      if (configured && supabaseRead.orders === "loading") {
        return { status: "failed", error: "Orders are still loading from Supabase." };
      }

      const current = getOpsSnapshot();
      const order = current.orders.find((item) => item.id === orderId);
      if (!order) {
        return { status: "failed", error: "Order not found." };
      }
      if (order.fulfillmentStatus !== "shipped") {
        return {
          status: "failed",
          error: `Cannot mark as delivered from ${order.fulfillmentStatus}. Only shipped orders can be delivered.`,
        };
      }

      const shouldRequestReview =
        current.automations["review-request"] &&
        order.paymentStatus === "paid" &&
        !order.reviewRequested;

      const localDelivered: OrderRecord = {
        ...order,
        fulfillmentStatus: "delivered",
        ...(shouldRequestReview ? { reviewRequested: true } : {}),
      };

      if (!configured) {
        const event = shouldRequestReview
          ? {
              id: nextEventId(),
              timestamp: formatEventTimestamp(new Date()),
              automationName: "Post-Purchase Review Request",
              product: `${order.id} · ${order.product}`,
              trigger: "Order became Delivered",
              result: "Review request scheduled",
            }
          : null;
        applyLocalOrder(localDelivered, event);
        setOrderWriteNotice({
          tone: "success",
          message: event
            ? "Order marked as delivered locally. Review request logged."
            : "Order marked as delivered locally.",
        });
        return { status: "success", event };
      }

      orderWritePendingRef.current = true;
      setOrderWritePendingId(orderId);
      setOrderWriteNotice(null);

      try {
        const patch = shouldRequestReview
          ? { fulfillment_status: "delivered" as const, review_requested: true }
          : { fulfillment_status: "delivered" as const };
        const updateResult = await updateOrderFulfillment(orderId, "shipped", patch);
        if (updateResult.status !== "ok") {
          setOrderWriteNotice({ tone: "error", message: updateResult.error });
          return { status: "failed", error: updateResult.error };
        }

        bumpSupabaseWriteEpoch("orders");
        applyLocalOrder(updateResult.data, null);

        if (!shouldRequestReview) {
          setOrderWriteNotice({
            tone: "success",
            message: `${updateResult.data.id} saved as delivered.`,
          });
          return { status: "success", event: null };
        }

        const candidate = {
          id: nextEventId(),
          timestamp: formatEventTimestamp(new Date()),
          automationName: "Post-Purchase Review Request" as const,
          product: `${order.id} · ${order.product}`,
          trigger: "Order became Delivered",
          result: "Review request scheduled",
        };

        const insertResult = await insertActivityEvent({
          id: candidate.id,
          occurredAt: candidate.timestamp,
          automationId: "review-request",
          automationName: candidate.automationName,
          subject: candidate.product,
          trigger: candidate.trigger,
          result: candidate.result,
        });

        if (insertResult.status !== "ok") {
          const error = `Delivery saved to Supabase, but review automation logging failed. ${insertResult.error}`;
          setOrderWriteNotice({ tone: "warning", message: error });
          return { status: "saved-log-failed", error };
        }

        bumpSupabaseWriteEpoch("events");
        applyLocalOrder(updateResult.data, insertResult.data);
        setOrderWriteNotice({
          tone: "success",
          message: `${updateResult.data.id} saved as delivered. Post-Purchase Review Request logged.`,
        });
        return { status: "success", event: insertResult.data };
      } finally {
        orderWritePendingRef.current = false;
        setOrderWritePendingId(null);
      }
    },
    [applyLocalOrder, configured, nextEventId, supabaseRead.orders],
  );

  const deliverNextQualifyingOrder = useCallback(async () => {
    const current = getOpsSnapshot();
    const order = current.orders.find(
      (item) =>
        item.paymentStatus === "paid" &&
        item.fulfillmentStatus === "shipped" &&
        !item.reviewRequested,
    );

    if (!order) {
      return;
    }

    await markOrderDelivered(order.id);
  }, [markOrderDelivered]);

  const dismissToast = useCallback(() => {
    setToastEvent(null);
  }, []);

  const resetDemoData = useCallback(() => {
    resetOpsSnapshot();
    setToastEvent(null);
    setStockWriteNotice(null);
    setOrderWriteNotice(null);
    setAutomationWriteNotice(null);
    setCartRecoveryNotice(null);
    setVipTaggingNotice(null);
    if (configured) {
      setSupabaseRead({
        configured: true,
        products: "loading",
        events: "loading",
        orders: "loading",
        customers: "loading",
        automations: "loading",
        carts: "loading",
        productsError: null,
        eventsError: null,
        ordersError: null,
        customersError: null,
        automationsError: null,
        cartsError: null,
        privilegeBlocked: false,
      });
    }
    setSyncNonce((current) => current + 1);
  }, [configured]);

  const value = useMemo(
    () => ({
      products: data.products,
      events: data.events,
      orders: data.orders,
      customers: data.customers,
      carts: data.carts,
      automations: data.automations,
      toastEvent,
      stockWriteNotice,
      stockWritePending,
      orderWriteNotice,
      orderWritePendingId,
      automationWriteNotice,
      automationWritePendingId,
      cartRecoveryNotice,
      cartRecoveryPending,
      vipTaggingNotice,
      vipTaggingPending,
      supabaseRead,
      adjustStock,
      toggleAutomation,
      evaluateVipCustomers,
      simulateVipQualification,
      recoverAbandonedCarts,
      markOrderShipped,
      markOrderDelivered,
      deliverNextQualifyingOrder,
      resetDemoData,
      dismissToast,
    }),
    [
      data,
      toastEvent,
      stockWriteNotice,
      stockWritePending,
      orderWriteNotice,
      orderWritePendingId,
      automationWriteNotice,
      automationWritePendingId,
      cartRecoveryNotice,
      cartRecoveryPending,
      vipTaggingNotice,
      vipTaggingPending,
      supabaseRead,
      adjustStock,
      toggleAutomation,
      evaluateVipCustomers,
      simulateVipQualification,
      recoverAbandonedCarts,
      markOrderShipped,
      markOrderDelivered,
      deliverNextQualifyingOrder,
      resetDemoData,
      dismissToast,
    ],
  );

  return <OpsContext.Provider value={value}>{children}</OpsContext.Provider>;
}

export function useOps() {
  const value = useContext(OpsContext);

  if (!value) {
    throw new Error("useOps must be used within OpsProvider");
  }

  return value;
}
