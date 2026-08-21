import Link from "next/link";
import { FulfillmentStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPeso } from "@/lib/format";
import type { OrderRecord } from "@/lib/types";

type RecentOrdersProps = {
  orders: OrderRecord[];
};

export function RecentOrders({ orders }: RecentOrdersProps) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <div>
          <CardTitle>Recent Orders</CardTitle>
          <CardDescription>Latest storefront transactions</CardDescription>
        </div>
        <Link href="/orders" className="text-xs font-medium text-teal-700 hover:text-teal-800">
          View all
        </Link>
      </CardHeader>
      <CardBody className="overflow-x-auto px-0 pb-0">
        <table className="min-w-[760px] w-full text-left text-sm">
          <thead className="border-y border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-2.5 font-medium">Order</th>
              <th className="px-5 py-2.5 font-medium">Customer</th>
              <th className="px-5 py-2.5 font-medium">Product</th>
              <th className="hidden px-5 py-2.5 font-medium sm:table-cell">Date</th>
              <th className="px-5 py-2.5 font-medium">Total</th>
              <th className="px-5 py-2.5 font-medium">Payment</th>
              <th className="px-5 py-2.5 font-medium">Fulfillment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                  No orders yet.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                    {order.id}
                  </td>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-800">{order.customer}</div>
                    <div className="text-xs text-slate-500">{order.email}</div>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{order.product}</td>
                  <td className="hidden whitespace-nowrap px-5 py-3 text-slate-500 sm:table-cell">
                    {order.date}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                    {formatPeso(order.total)}
                  </td>
                  <td className="px-5 py-3">
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="px-5 py-3">
                    <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}
