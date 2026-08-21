"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AdjustStockModal } from "@/components/inventory/adjust-stock-modal";
import { InventorySummaryCard } from "@/components/inventory/inventory-summary-card";
import { InventoryStockBadge } from "@/components/ui/badge";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { productCategories } from "@/lib/inventory-data";
import { formatNumber, formatPeso } from "@/lib/format";
import { getInventoryMetrics, getStockStatus, isLowStock, isOutOfStock } from "@/lib/stock";
import { useOps } from "@/components/ops/ops-provider";
import { SupabaseStatusBanner } from "@/components/ops/supabase-status-banner";
import type { InventoryProduct, InventoryStockStatus, ProductCategory } from "@/lib/types";

type StatusFilter = "all" | InventoryStockStatus;
type CategoryFilter = "all" | ProductCategory;
type CardFilter = "all" | "low-stock" | "out-of-stock";

function getResultLabel(cardFilter: CardFilter, count: number) {
  if (cardFilter === "low-stock") {
    return count === 1 ? "Showing 1 low-stock product" : `Showing ${count} low-stock products`;
  }

  if (cardFilter === "out-of-stock") {
    return count === 1
      ? "Showing 1 out-of-stock product"
      : `Showing ${count} out-of-stock products`;
  }

  return count === 1 ? "Showing 1 product" : `Showing ${count} products`;
}

export function InventoryBoard() {
  const { products, adjustStock, supabaseRead, stockWriteNotice, stockWritePending } = useOps();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [cardFilter, setCardFilter] = useState<CardFilter>("all");
  const [selectedProduct, setSelectedProduct] = useState<InventoryProduct | null>(null);

  const summary = useMemo(() => getInventoryMetrics(products), [products]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return products.filter((product) => {
      const status = getStockStatus(product.stock, product.threshold);
      const matchesQuery =
        normalizedQuery.length === 0 ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.sku.toLowerCase().includes(normalizedQuery);
      const matchesCard =
        cardFilter === "all" ||
        (cardFilter === "low-stock" && isLowStock(product)) ||
        (cardFilter === "out-of-stock" && isOutOfStock(product));
      const matchesStatus = statusFilter === "all" || status === statusFilter;
      const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;

      return matchesQuery && matchesCard && matchesStatus && matchesCategory;
    });
  }, [products, query, cardFilter, statusFilter, categoryFilter]);

  const selected = selectedProduct
    ? (products.find((product) => product.id === selectedProduct.id) ?? null)
    : null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InventorySummaryCard
          id="total"
          label="Total Products"
          value={summary.totalProducts}
          active={cardFilter === "all"}
          onClick={() => setCardFilter("all")}
        />
        <InventorySummaryCard
          id="low"
          label="Low Stock"
          value={summary.lowStockCount}
          active={cardFilter === "low-stock"}
          onClick={() => setCardFilter("low-stock")}
        />
        <InventorySummaryCard
          id="out"
          label="Out of Stock"
          value={summary.outOfStockCount}
          active={cardFilter === "out-of-stock"}
          onClick={() => setCardFilter("out-of-stock")}
        />
        <InventorySummaryCard
          id="value"
          label="Inventory Value"
          value={summary.inventoryValue}
          format="currency"
        />
      </section>

      <Card className="min-w-0">
        <CardHeader>
          <div>
            <CardTitle>Inventory</CardTitle>
            <CardDescription>
              {getResultLabel(cardFilter, filteredProducts.length)}
            </CardDescription>
            <div className="mt-1">
              <SupabaseStatusBanner
                label="products"
                status={supabaseRead.products}
                error={supabaseRead.productsError}
              />
              {stockWriteNotice ? (
                <p
                  className={`mt-1 text-xs ${
                    stockWriteNotice.tone === "success"
                      ? "text-teal-700"
                      : stockWriteNotice.tone === "warning"
                        ? "text-amber-700"
                        : "text-rose-700"
                  }`}
                  role="status"
                >
                  {stockWriteNotice.message}
                </p>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 pb-4 sm:flex-row sm:flex-wrap">
          <label className="relative min-w-0 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search product or SKU"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none ring-teal-500/30 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2"
            />
          </label>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none ring-teal-500/30 focus:border-teal-500 focus:bg-white focus:ring-2"
            aria-label="Filter by stock status"
          >
            <option value="all">All stock statuses</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none ring-teal-500/30 focus:border-teal-500 focus:bg-white focus:ring-2"
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {productCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <CardBody className="overflow-x-auto px-0 pb-0">
          <table className="min-w-[960px] w-full text-left text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Product</th>
                <th className="px-5 py-2.5 font-medium">SKU</th>
                <th className="px-5 py-2.5 font-medium">Category</th>
                <th className="px-5 py-2.5 font-medium">Price</th>
                <th className="px-5 py-2.5 font-medium">Current Stock</th>
                <th className="px-5 py-2.5 font-medium">Reorder Threshold</th>
                <th className="px-5 py-2.5 font-medium">Stock Status</th>
                <th className="px-5 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    No products match the current search or filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const status = getStockStatus(product.stock, product.threshold);

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-medium text-slate-900">{product.name}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-500">{product.sku}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">{product.category}</td>
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                        {formatPeso(product.price)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">
                        {formatNumber(product.stock)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-700">
                        {formatNumber(product.threshold)}
                      </td>
                      <td className="px-5 py-3">
                        <InventoryStockBadge status={status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          disabled={stockWritePending || supabaseRead.products === "loading"}
                          className="text-sm font-medium text-teal-700 hover:text-teal-800 disabled:cursor-not-allowed disabled:text-slate-400"
                        >
                          Adjust Stock
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {selected ? (
        <AdjustStockModal
          product={selected}
          pending={stockWritePending}
          onClose={() => {
            if (!stockWritePending) {
              setSelectedProduct(null);
            }
          }}
          onApply={async (mode, amount) => {
            const result = await adjustStock(selected.id, mode, amount);
            if (result.status !== "failed") {
              setSelectedProduct(null);
            }
            return result;
          }}
        />
      ) : null}
    </div>
  );
}
