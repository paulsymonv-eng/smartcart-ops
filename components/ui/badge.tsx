import type {
  CustomerSegment,
  FulfillmentStatus,
  InventoryStockStatus,
  OrderStatus,
  PaymentStatus,
  StockSeverity,
} from "@/lib/types";

const orderStyles: Record<OrderStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  processing: "bg-amber-50 text-amber-700 ring-amber-600/15",
  shipped: "bg-sky-50 text-sky-700 ring-sky-600/15",
  delivered: "bg-slate-100 text-slate-700 ring-slate-500/15",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-600/15",
};

const orderLabels: Record<OrderStatus, string> = {
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const stockStyles: Record<StockSeverity, string> = {
  critical: "bg-rose-50 text-rose-700 ring-rose-600/15",
  low: "bg-amber-50 text-amber-700 ring-amber-600/15",
  watch: "bg-slate-100 text-slate-600 ring-slate-500/15",
};

const stockLabels: Record<StockSeverity, string> = {
  critical: "Critical",
  low: "Low",
  watch: "Watch",
};

type BadgeProps = {
  children: string;
  className?: string;
};

export function Badge({ children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${className}`}
    >
      {children}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge className={orderStyles[status]}>{orderLabels[status]}</Badge>;
}

export function StockSeverityBadge({ severity }: { severity: StockSeverity }) {
  return <Badge className={stockStyles[severity]}>{stockLabels[severity]}</Badge>;
}

const paymentStyles: Record<PaymentStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  pending: "bg-amber-50 text-amber-700 ring-amber-600/15",
  refunded: "bg-slate-100 text-slate-700 ring-slate-500/15",
};

const paymentLabels: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  refunded: "Refunded",
};

const fulfillmentStyles: Record<FulfillmentStatus, string> = {
  processing: "bg-amber-50 text-amber-700 ring-amber-600/15",
  shipped: "bg-sky-50 text-sky-700 ring-sky-600/15",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-600/15",
};

const fulfillmentLabels: Record<FulfillmentStatus, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge className={paymentStyles[status]}>{paymentLabels[status]}</Badge>;
}

export function FulfillmentStatusBadge({ status }: { status: FulfillmentStatus }) {
  return <Badge className={fulfillmentStyles[status]}>{fulfillmentLabels[status]}</Badge>;
}

const inventoryStockStyles: Record<InventoryStockStatus, string> = {
  "in-stock": "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  "low-stock": "bg-amber-50 text-amber-700 ring-amber-600/15",
  "out-of-stock": "bg-rose-50 text-rose-700 ring-rose-600/15",
};

const inventoryStockLabels: Record<InventoryStockStatus, string> = {
  "in-stock": "In Stock",
  "low-stock": "Low Stock",
  "out-of-stock": "Out of Stock",
};

export function InventoryStockBadge({ status }: { status: InventoryStockStatus }) {
  return <Badge className={inventoryStockStyles[status]}>{inventoryStockLabels[status]}</Badge>;
}

export function EnabledBadge({ enabled }: { enabled: boolean }) {
  return (
    <Badge className={enabled ? "bg-emerald-50 text-emerald-700 ring-emerald-600/15" : "bg-slate-100 text-slate-600 ring-slate-500/15"}>
      {enabled ? "Enabled" : "Disabled"}
    </Badge>
  );
}

const customerSegmentStyles: Record<CustomerSegment, string> = {
  new: "bg-teal-50 text-teal-700 ring-teal-600/15",
  repeat: "bg-amber-50 text-amber-700 ring-amber-600/15",
  vip: "bg-violet-50 text-violet-700 ring-violet-600/15",
};

const customerSegmentLabels: Record<CustomerSegment, string> = {
  new: "New",
  repeat: "Repeat",
  vip: "VIP",
};

export function CustomerSegmentBadge({ segment }: { segment: CustomerSegment }) {
  return <Badge className={customerSegmentStyles[segment]}>{customerSegmentLabels[segment]}</Badge>;
}
