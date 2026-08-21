import type { LucideIcon } from "lucide-react";
import { Activity, CheckCircle2, Play, Workflow } from "lucide-react";
import { formatNumber } from "@/lib/format";

const iconWrap: Record<string, string> = {
  total: "bg-sky-50 text-sky-700",
  active: "bg-teal-50 text-teal-700",
  today: "bg-amber-50 text-amber-700",
  success: "bg-emerald-50 text-emerald-700",
};

const icons: Record<string, LucideIcon> = {
  total: Workflow,
  active: Play,
  today: Activity,
  success: CheckCircle2,
};

type AutomationSummaryCardProps = {
  id: string;
  label: string;
  value: number;
};

export function AutomationSummaryCard({ id, label, value }: AutomationSummaryCardProps) {
  const Icon = icons[id] ?? Workflow;

  return (
    <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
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
    </article>
  );
}
