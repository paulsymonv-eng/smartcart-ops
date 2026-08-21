import type { LucideIcon } from "lucide-react";
import { Repeat, Star, UserPlus, Users } from "lucide-react";
import { formatNumber } from "@/lib/format";

const iconWrap: Record<string, string> = {
  total: "bg-sky-50 text-sky-700",
  new: "bg-teal-50 text-teal-700",
  repeat: "bg-amber-50 text-amber-700",
  vip: "bg-violet-50 text-violet-700",
};

const icons: Record<string, LucideIcon> = {
  total: Users,
  new: UserPlus,
  repeat: Repeat,
  vip: Star,
};

type CustomerSummaryCardProps = {
  id: string;
  label: string;
  value: number;
  active?: boolean;
  onClick?: () => void;
};

export function CustomerSummaryCard({
  id,
  label,
  value,
  active = false,
  onClick,
}: CustomerSummaryCardProps) {
  const Icon = icons[id] ?? Users;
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
