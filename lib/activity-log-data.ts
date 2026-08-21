import type { ActivityLogEvent } from "@/lib/types";

export const activityLogEvents: ActivityLogEvent[] = [
  {
    id: "EVT-001",
    timestamp: "Aug 18, 2026, 9:42 AM",
    automationName: "Low Stock Alert",
    product: "Ceramic Pour-Over Set",
    trigger: "Stock dropped below reorder threshold",
    result: "Alert created",
  },
  {
    id: "EVT-002",
    timestamp: "Aug 17, 2026, 4:18 PM",
    automationName: "Low Stock Alert",
    product: "Benguet Arabica 250g",
    trigger: "Stock dropped below reorder threshold",
    result: "Alert created",
  },
  {
    id: "EVT-003",
    timestamp: "Aug 16, 2026, 11:05 AM",
    automationName: "Out of Stock Alert",
    product: "Bamboo Cutlery Set",
    trigger: "Stock reached zero",
    result: "Out of stock alert created",
  },
];
