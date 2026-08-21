import type { InventoryProduct, InventoryStockStatus } from "@/lib/types";

export function getStockStatus(stock: number, threshold: number): InventoryStockStatus {
  if (stock === 0) {
    return "out-of-stock";
  }

  if (stock > 0 && stock <= threshold) {
    return "low-stock";
  }

  return "in-stock";
}

export function isLowStock(product: InventoryProduct) {
  return product.stock > 0 && product.stock <= product.threshold;
}

export function isOutOfStock(product: InventoryProduct) {
  return product.stock === 0;
}

export function getInventoryMetrics(products: InventoryProduct[]) {
  const totalProducts = products.length;
  const lowStockProducts = products.filter(isLowStock);
  const outOfStockProducts = products.filter(isOutOfStock);
  const inventoryValue = products.reduce(
    (total, product) => total + product.price * product.stock,
    0,
  );

  return {
    totalProducts,
    lowStockCount: lowStockProducts.length,
    outOfStockCount: outOfStockProducts.length,
    inventoryValue,
  };
}
