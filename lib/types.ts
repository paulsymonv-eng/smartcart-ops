export type OrderStatus =
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type StockSeverity = "critical" | "low" | "watch";

export type NavItem = {
  label: string;
  href: string;
  icon: "dashboard" | "orders" | "inventory" | "customers" | "automations" | "activity";
};

export type KpiCard = {
  id: string;
  label: string;
  value: number;
  format: "currency" | "number";
  change?: number;
  changeLabel: string;
};

export type MonthlySales = {
  month: string;
  revenue: number;
  orders: number;
};

export type Order = {
  id: string;
  customer: string;
  location: string;
  date: string;
  items: number;
  total: number;
  status: OrderStatus;
};

export type LowStockItem = {
  id: string;
  name: string;
  sku: string;
  stock: number;
  threshold: number;
  severity: StockSeverity;
};

export type PaymentStatus = "paid" | "pending" | "refunded";

export type FulfillmentStatus = "processing" | "shipped" | "delivered" | "cancelled";

export type OrderRecord = {
  id: string;
  customer: string;
  email: string;
  product: string;
  quantity: number;
  date: string;
  total: number;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  shippingAddress: string;
  reviewRequested?: boolean;
};

export type ProductCategory = "Coffee" | "Home" | "Beauty" | "Gadgets" | "Food";

export type InventoryStockStatus = "in-stock" | "low-stock" | "out-of-stock";

export type InventoryProduct = {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  stock: number;
  threshold: number;
};

export type ActivityLogEvent = {
  id: string;
  timestamp: string;
  automationName: string;
  product: string;
  trigger: string;
  result: string;
};

export type StockAdjustMode = "increase" | "decrease" | "set";

export type AutomationId =
  | "low-stock"
  | "out-of-stock"
  | "vip-tagging"
  | "abandoned-cart"
  | "review-request";

export type AutomationDefinition = {
  id: AutomationId;
  name: string;
  description: string;
  trigger: string;
  action: string;
};

export type CustomerSegment = "new" | "repeat" | "vip";

export type CustomerRecord = {
  id: string;
  name: string;
  email: string;
  location: string;
  orderCount: number;
  totalSpend: number;
  tags: string[];
};

export type AbandonedCart = {
  id: string;
  customer: string;
  email: string;
  product: string;
  total: number;
  abandonedAt: string;
  recovered: boolean;
};
