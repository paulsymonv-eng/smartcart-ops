import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCompactPeso, formatPeso } from "@/lib/format";
import { monthlySales } from "@/lib/mock-data";

function buildAreaPath(values: number[], width: number, height: number) {
  const max = Math.max(...values);
  const min = Math.min(...values) * 0.72;
  const range = max - min || 1;
  const step = width / (values.length - 1);

  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / range) * height;
    return { x, y };
  });

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return { line, area, points };
}

export function SalesOverview() {
  const width = 720;
  const height = 180;
  const values = monthlySales.map((item) => item.revenue);
  const { line, area, points } = buildAreaPath(values, width, height);
  const latest = monthlySales[monthlySales.length - 1];
  const previous = monthlySales[monthlySales.length - 2];
  const peak = monthlySales.reduce((best, item) =>
    item.revenue > best.revenue ? item : best,
  );

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Historical Sales Overview</CardTitle>
          <CardDescription>
            Demo historical sales data — separate from current operational orders
          </CardDescription>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold text-slate-900">{formatPeso(latest.revenue)}</p>
          <p className="text-xs text-slate-500">August 2026</p>
        </div>
      </CardHeader>
      <CardBody>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              This month
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {formatCompactPeso(latest.revenue)}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Previous month
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {formatCompactPeso(previous.revenue)}
            </p>
          </div>
          <div className="col-span-2 rounded-lg bg-slate-50 px-3 py-2 sm:col-span-1">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Peak month
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {peak.month} · {formatCompactPeso(peak.revenue)}
            </p>
          </div>
        </div>

        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-44 w-full overflow-visible"
            role="img"
            aria-label="Monthly sales chart"
          >
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0d9488" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0d9488" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#salesFill)" />
            <path
              d={line}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.map((point, index) => (
              <circle
                key={monthlySales[index].month}
                cx={point.x}
                cy={point.y}
                r={index === points.length - 1 ? 4.5 : 3}
                fill={index === points.length - 1 ? "#0f766e" : "#fff"}
                stroke="#0f766e"
                strokeWidth="2"
              />
            ))}
          </svg>
          <div className="mt-2 grid grid-cols-12 text-center text-[10px] font-medium text-slate-400 sm:text-xs">
            {monthlySales.map((item) => (
              <span key={item.month}>{item.month}</span>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
