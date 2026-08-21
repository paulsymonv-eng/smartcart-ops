import type { CustomerRecord } from "@/lib/types";

/**
 * Lifetime customer overlays for shoppers who already have history beyond
 * the 14 orders currently shown on the Orders page. Email is the unique key.
 * Remaining order customers are added by reconcileCustomersWithOrders().
 */
export const customers: CustomerRecord[] = [
  {
    id: "CUS-1001",
    name: "Maria Santos",
    email: "maria.santos@inbox.ph",
    location: "Quezon City",
    orderCount: 12,
    totalSpend: 18_540,
    tags: [],
  },
  {
    id: "CUS-1002",
    name: "Juan Dela Cruz",
    email: "juan.delacruz@email.ph",
    location: "Cebu City",
    orderCount: 3,
    totalSpend: 4_280,
    tags: [],
  },
  {
    id: "CUS-1003",
    name: "Ana Reyes",
    email: "ana.reyes@mail.ph",
    location: "Makati",
    orderCount: 15,
    totalSpend: 22_410,
    tags: ["VIP"],
  },
  {
    id: "CUS-1004",
    name: "Carlo Mendoza",
    email: "carlo.mendoza@inbox.ph",
    location: "Davao City",
    orderCount: 7,
    totalSpend: 14_180,
    tags: [],
  },
  {
    id: "CUS-1005",
    name: "Jasmine Cruz",
    email: "jasmine.cruz@email.ph",
    location: "Iloilo City",
    orderCount: 5,
    totalSpend: 8_960,
    tags: [],
  },
];
