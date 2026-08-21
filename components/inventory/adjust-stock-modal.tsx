"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatNumber, formatPeso } from "@/lib/format";
import { getStockStatus } from "@/lib/stock";
import type { InventoryProduct, StockAdjustMode } from "@/lib/types";
import type { AdjustStockResult } from "@/components/ops/ops-provider";
import { InventoryStockBadge } from "@/components/ui/badge";

type AdjustStockModalProps = {
  product: InventoryProduct;
  pending?: boolean;
  onClose: () => void;
  onApply: (mode: StockAdjustMode, amount: number) => Promise<AdjustStockResult>;
};

const modes: { id: StockAdjustMode; label: string }[] = [
  { id: "increase", label: "Increase" },
  { id: "decrease", label: "Decrease" },
  { id: "set", label: "Set quantity" },
];

export function AdjustStockModal({ product, pending = false, onClose, onApply }: AdjustStockModalProps) {
  const [mode, setMode] = useState<StockAdjustMode>("increase");
  const [amount, setAmount] = useState("1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsedAmount = Number(amount);
  const isValid =
    Number.isFinite(parsedAmount) &&
    parsedAmount >= 0 &&
    amount.trim() !== "" &&
    (mode === "set" || parsedAmount > 0);
  const busy = saving || pending;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose]);

  function previewStock() {
    if (!isValid) {
      return product.stock;
    }

    if (mode === "increase") {
      return product.stock + Math.floor(parsedAmount);
    }

    if (mode === "decrease") {
      return Math.max(0, product.stock - Math.floor(parsedAmount));
    }

    return Math.max(0, Math.floor(parsedAmount));
  }

  const nextStock = previewStock();
  const nextStatus = getStockStatus(nextStock, product.threshold);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close adjust stock"
        className="absolute inset-0 bg-slate-950/40"
        onClick={() => {
          if (!busy) {
            onClose();
          }
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjust-stock-title"
        className="relative w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
              Adjust stock
            </p>
            <h2 id="adjust-stock-title" className="mt-1 text-lg font-semibold text-slate-900">
              {product.name}
            </h2>
            <p className="text-xs text-slate-500">{product.sku}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:text-slate-300"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          className="space-y-4 px-5 py-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!isValid || busy) {
              return;
            }
            setError(null);
            setSaving(true);
            try {
              const result = await onApply(mode, Math.floor(parsedAmount));
              if (result.status === "failed") {
                setError(result.error);
              }
            } catch (submitError) {
              setError(
                submitError instanceof Error
                  ? submitError.message
                  : "Stock update failed.",
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Current stock
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {formatNumber(product.stock)} · threshold {formatNumber(product.threshold)}
              </p>
            </div>
            <p className="text-sm font-medium text-slate-600">{formatPeso(product.price)}</p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {modes.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() => setMode(item.id)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                  mode === item.id
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {mode === "set" ? "New quantity" : "Quantity"}
            </span>
            <input
              type="number"
              min={0}
              step={1}
              value={amount}
              disabled={busy}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none ring-teal-500/30 focus:border-teal-500 focus:bg-white focus:ring-2"
            />
          </label>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Resulting stock
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">{formatNumber(nextStock)}</span>
              <InventoryStockBadge status={nextStatus} />
            </div>
          </div>

          {error ? (
            <p className="text-sm text-rose-700" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-9 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid || busy}
              className="h-9 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {busy ? "Saving…" : "Apply adjustment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
