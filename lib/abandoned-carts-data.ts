import type { AbandonedCart } from "@/lib/types";

export const abandonedCarts: AbandonedCart[] = [
  {
    id: "CART-2041",
    customer: "Paolo Garcia",
    email: "paolo.garcia@email.ph",
    product: "Bamboo Cutlery Set",
    total: 1_275,
    abandonedAt: "Aug 19, 2026, 8:14 AM",
    recovered: false,
  },
  {
    id: "CART-2042",
    customer: "Bianca Aquino",
    email: "bianca.aquino@email.ph",
    product: "Ube Cheesecake Mix",
    total: 1_560,
    abandonedAt: "Aug 18, 2026, 9:40 PM",
    recovered: false,
  },
  {
    id: "CART-2040",
    customer: "Erika Lim",
    email: "erika.lim@mail.ph",
    product: "Barako Coffee 500g",
    total: 760,
    abandonedAt: "Aug 17, 2026, 3:05 PM",
    recovered: true,
  },
];
