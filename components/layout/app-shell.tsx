"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { OpsProvider, useOps } from "@/components/ops/ops-provider";
import { AutomationToast } from "@/components/ui/automation-toast";
import { navItems } from "@/lib/navigation";

const pageCopy: Record<string, { title: string; subtitle?: string }> = {
  "/": {
    title: "Dashboard",
    subtitle: "Store performance and automation recovery at a glance",
  },
  "/orders": {
    title: "Orders",
    subtitle: "Track payments, fulfillment, and customer orders",
  },
  "/inventory": {
    title: "Inventory",
    subtitle: "Track stock levels, reorder points, and inventory value",
  },
  "/customers": {
    title: "Customers",
    subtitle: "Profiles, segments, and VIP tagging",
  },
  "/automations": {
    title: "Automations",
    subtitle: "Enable, monitor, and simulate ecommerce automation rules",
  },
  "/activity-log": {
    title: "Activity Log",
    subtitle: "Automation events triggered by store operations",
  },
};

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const current = pageCopy[pathname] ?? {
    title: navItems.find((item) => item.href === pathname)?.label ?? "SmartCart Ops",
  };

  return (
    <OpsProvider>
      <div className="flex min-h-full bg-slate-100">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            title={current.title}
            subtitle={current.subtitle}
            onMenuClick={() => setSidebarOpen(true)}
          />
          <SupabasePrivilegeNotice />
          <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>
          <AutomationToast />
        </div>
      </div>
    </OpsProvider>
  );
}

function SupabasePrivilegeNotice() {
  const { supabaseRead } = useOps();

  if (!supabaseRead.privilegeBlocked) {
    return null;
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6">
      Supabase GRANT/privilege blocked SELECT on one or more tables. See the page status for the
      exact database error. Add GRANT SELECT for the `anon` role if needed. Do not add public write
      policies.
    </div>
  );
}
