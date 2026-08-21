import type { MonthlySales } from "@/lib/types";

export const storeName = "Kape & Home";
export const storeTagline = "Philippine lifestyle store";
export const reportingPeriod = "Last 30 days";

export const monthlySales: MonthlySales[] = [
  { month: "Sep", revenue: 980_400, orders: 1240 },
  { month: "Oct", revenue: 1_052_800, orders: 1312 },
  { month: "Nov", revenue: 1_246_150, orders: 1498 },
  { month: "Dec", revenue: 1_894_720, orders: 2186 },
  { month: "Jan", revenue: 1_118_360, orders: 1384 },
  { month: "Feb", revenue: 976_540, orders: 1210 },
  { month: "Mar", revenue: 1_184_900, orders: 1422 },
  { month: "Apr", revenue: 1_326_780, orders: 1568 },
  { month: "May", revenue: 1_412_450, orders: 1644 },
  { month: "Jun", revenue: 1_287_610, orders: 1510 },
  { month: "Jul", revenue: 1_563_220, orders: 1824 },
  { month: "Aug", revenue: 1_847_320, orders: 2156 },
];
