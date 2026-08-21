import type { LucideIcon } from "lucide-react";
import { Ban, Clock, PackageCheck, ShoppingBag, Truck } from "lucide-react";
import { formatNumber } from "@/lib/format";

const iconWrap: Record<string, string> = {
  total: "bg-sky-50 text-sky-700",
  processing: "bg-amber-50 text-amber-700",
  shipped: "bg-sky-50 text-sky-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-rose-50 text-rose-700",
};

const icons: Record<string, LucideIcon> = {
  total: ShoppingBag,
  processing: Clock,
  shipped: Truck,
  delivered: PackageCheck,
  cancelled: Ban,
};

type OrderSummaryCardProps = {
  id: string;
  label: string;
  value: number;
  active?: boolean;
  onClick?: () => void;
};

export function OrderSummaryCard({
  id,
  label,
  value,
  active = false,
  onClick,
}: OrderSummaryCardProps) {
  const Icon = icons[id] ?? ShoppingBag;
  const className = `rounded-xl border bg-white p-5 shadow-sm text-left transition-shadow ${
    active
      ? "border-teal-600 ring-2 ring-teal-600/20 shadow-md"
      : "border-slate-200/80"
  } ${onClick ? "cursor-pointer hover:border-teal-500/70" : ""}`;

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconWrap[id] ?? "bg-slate-100 text-slate-700"}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
        {formatNumber(value)}
      </p>
    </>
  );

  if (!onClick) {
    return <article className={className}>{content}</article>;
  }

  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={className}>
      {content}
    </button>
  );
}
