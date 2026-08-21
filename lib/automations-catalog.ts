import type { AutomationDefinition, AutomationId } from "@/lib/types";

export const automationCatalog: AutomationDefinition[] = [
  {
    id: "low-stock",
    name: "Low Stock Alert",
    description: "Warns ops when a product first drops to or below its reorder point.",
    trigger: "Stock crosses from above the reorder threshold to a value that is still greater than zero.",
    action: "Create a low-stock alert and write an Activity Log event.",
  },
  {
    id: "out-of-stock",
    name: "Out of Stock Alert",
    description: "Raises a critical alert as soon as sellable stock hits zero.",
    trigger: "Product stock changes from greater than zero to zero.",
    action: "Create a critical out-of-stock alert and write an Activity Log event.",
  },
  {
    id: "vip-tagging",
    name: "VIP Customer Tagging",
    description: "Tags high-value shoppers so Kape & Home can prioritize retention.",
    trigger: "Customer reaches ₱15,000 lifetime spend or 8 completed orders and is not already VIP.",
    action: "Automatically tag the customer as VIP and write an Activity Log event.",
  },
  {
    id: "abandoned-cart",
    name: "Abandoned Cart Recovery",
    description: "Recovers checkout drop-off with a simulated follow-up message.",
    trigger: "A mock cart remains abandoned and has not been recovered yet.",
    action: "Simulate sending a recovery message and write an Activity Log event.",
  },
  {
    id: "review-request",
    name: "Post-Purchase Review Request",
    description: "Asks delivered customers for a review after a successful fulfillment.",
    trigger: "An order's fulfillment status becomes Delivered.",
    action: "Simulate scheduling a review request and write an Activity Log event.",
  },
];

export const defaultAutomationState: Record<AutomationId, boolean> = {
  "low-stock": true,
  "out-of-stock": true,
  "vip-tagging": true,
  "abandoned-cart": true,
  "review-request": true,
};

export function getAutomationIdByName(name: string): AutomationId | null {
  const match = automationCatalog.find((item) => item.name === name);
  return match?.id ?? null;
}
