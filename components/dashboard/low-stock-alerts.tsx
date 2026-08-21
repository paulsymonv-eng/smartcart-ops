import { StockSeverityBadge } from "@/components/ui/badge";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import type { InventoryProduct, StockSeverity } from "@/lib/types";

type LowStockAlertsProps = {
  products: InventoryProduct[];
};

function getLowStockSeverity(stock: number, threshold: number): StockSeverity {
  const ratio = threshold === 0 ? 1 : stock / threshold;
  if (ratio <= 0.25) {
    return "critical";
  }
  if (ratio <= 0.5) {
    return "low";
  }
  return "watch";
}

export function LowStockAlerts({ products }: LowStockAlertsProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Low Stock Alerts</CardTitle>
          <CardDescription>Items approaching reorder point</CardDescription>
        </div>
        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
          {formatNumber(products.length)} SKUs
        </span>
      </CardHeader>
      <CardBody className="space-y-4">
        {products.length === 0 ? (
          <p className="text-sm text-slate-500">No low-stock products.</p>
        ) : (
          products.map((product) => {
            const percent = Math.max(6, Math.round((product.stock / product.threshold) * 100));
            const severity = getLowStockSeverity(product.stock, product.threshold);
            const barColor =
              severity === "critical"
                ? "bg-rose-500"
                : severity === "low"
                  ? "bg-amber-500"
                  : "bg-slate-400";

            return (
              <div key={product.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{product.name}</p>
                    <p className="text-xs text-slate-500">{product.sku}</p>
                  </div>
                  <StockSeverityBadge severity={severity} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {formatNumber(product.stock)} left · threshold {formatNumber(product.threshold)}
                  </span>
                  <span>{percent}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })
        )}
      </CardBody>
    </Card>
  );
}
