import type { LucideIcon } from "lucide-react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  PhilippinePeso,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { formatNumber, formatPercent, formatPeso } from "@/lib/format";
import type { KpiCard } from "@/lib/types";

const icons: Record<string, LucideIcon> = {
  revenue: PhilippinePeso,
  orders: ShoppingBag,
  aov: Banknote,
  recovered: RotateCcw,
};

const iconWrap: Record<string, string> = {
  revenue: "bg-teal-50 text-teal-700",
  orders: "bg-sky-50 text-sky-700",
  aov: "bg-violet-50 text-violet-700",
  recovered: "bg-emerald-50 text-emerald-700",
};

type StatCardProps = {
  card: KpiCard;
};

export function StatCard({ card }: StatCardProps) {
  const Icon = icons[card.id] ?? PhilippinePeso;
  const formattedValue =
    card.format === "currency" ? formatPeso(card.value) : formatNumber(card.value);

  return (
    <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{card.label}</p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconWrap[card.id] ?? "bg-slate-100 text-slate-700"}`}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
        {formattedValue}
      </p>
      {card.change === undefined ? (
        <p className="mt-2 text-xs text-slate-500">{card.changeLabel}</p>
      ) : (
        <div className="mt-2 flex items-center gap-1.5 text-xs">
          <span
            className={`inline-flex items-center gap-0.5 font-medium ${
              card.change >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {card.change >= 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {formatPercent(card.change)}
          </span>
          <span className="text-slate-500">{card.changeLabel}</span>
        </div>
      )}
    </article>
  );
}
