"use client";

import {
  Activity,
  LayoutDashboard,
  ShoppingBag,
  Sparkles,
  Users,
  Warehouse,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/lib/navigation";
import { storeName, storeTagline } from "@/lib/mock-data";
import { useOps } from "@/components/ops/ops-provider";
import type { NavItem } from "@/lib/types";

const icons: Record<NavItem["icon"], LucideIcon> = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  inventory: Warehouse,
  customers: Users,
  automations: Zap,
  activity: Activity,
};

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

function ResetDemoButton() {
  const { resetDemoData } = useOps();

  return (
    <button
      type="button"
      onClick={resetDemoData}
      className="mt-3 text-left text-[11px] font-medium text-slate-500 hover:text-slate-300"
    >
      Reset Demo Data
    </button>
  );
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        className={`fixed inset-0 z-30 bg-slate-950/50 transition-opacity lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-950 text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">SmartCart Ops</p>
            <p className="text-[11px] text-slate-400">Ecommerce automation</p>
          </div>
        </div>

        <nav className="mt-2 flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = icons[item.icon];
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-teal-500/15 text-white"
                    : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-teal-400" : ""}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 px-5 py-4">
          <p className="text-xs font-medium text-slate-300">{storeName}</p>
          <p className="text-[11px] text-slate-500">{storeTagline}</p>
          {process.env.NODE_ENV === "development" ? <ResetDemoButton /> : null}
        </div>
      </aside>
    </>
  );
}
