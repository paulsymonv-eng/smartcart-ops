import type { ActivityLogEvent, InventoryProduct, StockAdjustMode } from "@/lib/types";

export { formatEventTimestamp } from "@/lib/datetime";

export function applyStockChange(
  currentStock: number,
  mode: StockAdjustMode,
  amount: number,
): number {
  if (mode === "increase") {
    return currentStock + amount;
  }

  if (mode === "decrease") {
    return Math.max(0, currentStock - amount);
  }

  return Math.max(0, amount);
}

type BuildAutomationEventInput = {
  id: string;
  timestamp: string;
  product: InventoryProduct;
  previousStock: number;
  nextStock: number;
};

export function buildAutomationEvent({
  id,
  timestamp,
  product,
  previousStock,
  nextStock,
}: BuildAutomationEventInput): ActivityLogEvent | null {
  if (nextStock === 0 && previousStock !== 0) {
    return {
      id,
      timestamp,
      automationName: "Out of Stock Alert",
      product: product.name,
      trigger: "Stock reached zero",
      result: "Out of stock alert created",
    };
  }

  const crossedToLowStock =
    previousStock > product.threshold && nextStock > 0 && nextStock <= product.threshold;

  if (crossedToLowStock) {
    return {
      id,
      timestamp,
      automationName: "Low Stock Alert",
      product: product.name,
      trigger: "Stock dropped below reorder threshold",
      result: "Alert created",
    };
  }

  return null;
}

export function getAutomationToastMessage(event: ActivityLogEvent) {
  return `${event.automationName} triggered for ${event.product}`;
}
