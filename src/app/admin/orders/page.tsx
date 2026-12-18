
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Package,
} from "lucide-react";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

const allowedStatuses = [
  "pending",
  "awaiting_payment",
  "payment_verification",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "completed",
  "cancelled",
] as const;

type OrderStatus = (typeof allowedStatuses)[number];

type SearchParams = {
  q?: string | string[];
  status?: string | string[];
};

type AdminOrder = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  status: OrderStatus;
  fulfillment_method: "store_visit" | "home_delivery";
  payment_method: "esewa" | "bank_transfer" | "pay_at_shop";
  total_amount: number | string;
  currency: string;
  created_at: string;
};

function getStatusStyle(status: OrderStatus) {
  switch (status) {
    case "pending":
    case "awaiting_payment":
    case "payment_verification":
      return "bg-amber-50 text-amber-800 border-amber-200";

    case "confirmed":
    case "preparing":
    case "ready_for_pickup":
      return "bg-blue-50 text-blue-800 border-blue-200";

    case "completed":
      return "bg-green-50 text-green-800 border-green-200";

    case "cancelled":
      return "bg-red-50 text-red-800 border-red-200";
  }
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ").toUpperCase();
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();

  const searchValue = Array.isArray(params.q)
    ? params.q[0]
    : params.q;

  const statusValue = Array.isArray(params.status)
    ? params.status[0]
    : params.status;

  const search = searchValue
    ?.replace(/[^a-zA-Z0-9\s+_-]/g, " ")
    .trim()
    .slice(0, 80);

  let query = supabase
    .from("orders")
    .select(`
      id,
      order_number,
      customer_name,
      customer_phone,
      status,
      fulfillment_method,
      payment_method,
      total_amount,
      currency,
      created_at
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (search) {
    query = query.or(
      `order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_phone.ilike.%${search}%`
    );
  }

  if (
    statusValue &&
    allowedStatuses.includes(statusValue as OrderStatus)
  ) {
    query = query.eq("status", statusValue);
  }

  const { data, error } = await query;

  const orders = (data ?? []) as AdminOrder[];

  const pendingCount = orders.filter(
    (order) =>
      order.status === "pending" ||
      order.status === "awaiting_payment" ||
      order.status === "payment_verification"
  ).length;

  const progressCount = orders.filter(
    (order) =>
      order.status === "confirmed" ||
      order.status === "preparing" ||
      order.status === "ready_for_pickup"
  ).length;

  const completedCount = orders.filter(
    (order) => order.status === "completed"
  ).length;

  return (
    <main className="min-h-screen bg-[#f5f4f0]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-10">
        <Link
          href="/admin"
          className="mb-8 inline-flex items-center gap-2 text-xs tracking-widest text-[#777] hover:text-black"
        >
          <ArrowLeft size={15} />
          DASHBOARD
        </Link>

        <div className="mb-10">
          <p className="text-[10px] tracking-[0.3em] text-[#999]">
            STORE OPERATIONS
          </p>

          <h1 className="mt-3 font-editorial text-5xl">
            Customer orders.
          </h1>

          <p className="mt-3 text-sm text-[#777]">
            Review purchases, fulfilment and customer information.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-8 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            Unable to load orders. Please refresh the page or check your
            administrator permissions.
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "ORDERS LOADED",
              value: orders.length,
              icon: ShoppingBag,
            },
            {
              label: "PENDING",
              value: pendingCount,
              icon: Clock,
            },
            {
              label: "IN PROGRESS",
              value: progressCount,
              icon: Package,
            },
            {
              label: "COMPLETED",
              value: completedCount,
              icon: CheckCircle2,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="border border-[#e5e3dd] bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-[9px] tracking-widest text-[#999]">
                  {stat.label}
                </p>
                <stat.icon size={19} strokeWidth={1.4} />
              </div>

              <p className="mt-5 font-editorial text-4xl">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <form
          action="/admin/orders"
          method="GET"
          className="mb-6 grid gap-3 border border-[#e5e3dd] bg-white p-5 md:grid-cols-[1fr_220px_auto]"
        >
          <label className="relative">
            <span className="sr-only">Search orders</span>
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999]"
            />
            <input
              type="search"
              name="q"
              defaultValue={searchValue ?? ""}
              placeholder="Search order number, customer or phone"
              className="w-full border border-[#ddd] py-3 pl-10 pr-4 text-sm outline-none focus:border-black"
            />
          </label>

          <label>
            <span className="sr-only">Filter by order status</span>
            <select
              name="status"
              defaultValue={
                statusValue &&
                allowedStatuses.includes(statusValue as OrderStatus)
                  ? statusValue
                  : ""
              }
              className="w-full border border-[#ddd] bg-white px-3 py-3 text-sm outline-none focus:border-black"
            >
              <option value="">All statuses</option>
              {allowedStatuses.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="bg-black px-7 py-3 text-xs tracking-widest text-white hover:bg-[#333]"
          >
            FILTER ORDERS
          </button>
        </form>

        <section className="border border-[#e5e3dd] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e3dd] p-6">
            <div>
              <h2 className="font-editorial text-2xl">
                Order history
              </h2>
              <p className="mt-1 text-xs text-[#888]">
                Showing up to 100 most recent matching orders.
              </p>
            </div>

            <Link
              href="/admin/orders"
              className="text-[10px] tracking-widest underline"
            >
              CLEAR FILTERS
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <ShoppingBag
                size={34}
                strokeWidth={1}
                className="mx-auto text-[#aaa]"
              />

              <h3 className="mt-5 font-editorial text-2xl">
                No orders found.
              </h3>

              <p className="mt-2 text-sm text-[#888]">
                Customer orders will appear here after checkout.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#faf9f6]">
                  <tr className="text-[9px] tracking-widest text-[#888]">
                    <th className="px-5 py-4 font-medium">ORDER</th>
                    <th className="px-5 py-4 font-medium">CUSTOMER</th>
                    <th className="px-5 py-4 font-medium">FULFILMENT</th>
                    <th className="px-5 py-4 font-medium">PAYMENT</th>
                    <th className="px-5 py-4 font-medium">TOTAL</th>
                    <th className="px-5 py-4 font-medium">STATUS</th>
                    <th className="px-5 py-4 font-medium">DETAILS</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#eee]">
                  {orders.map((order) => (
                    <tr key={order.id} className="text-sm">
                      <td className="px-5 py-5">
                        <p className="font-medium">
                          {order.order_number}
                        </p>
                        <p className="mt-1 text-[10px] text-[#999]">
                          {formatDate(order.created_at)}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p>{order.customer_name}</p>
                        <p className="mt-1 text-xs text-[#888]">
                          {order.customer_phone}
                        </p>
                      </td>

                      <td className="px-5 py-5 text-xs">
                        {order.fulfillment_method === "store_visit"
                          ? "Store pickup"
                          : "Home delivery"}
                      </td>

                      <td className="px-5 py-5 text-xs">
                        {formatStatus(order.payment_method)}
                      </td>

                      <td className="px-5 py-5 font-medium">
                        {formatPrice(Number(order.total_amount))}
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`inline-block border px-2.5 py-1 text-[9px] tracking-wide ${getStatusStyle(order.status)}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-xs underline underline-offset-4 hover:text-[#777]"
                        >
                          VIEW ORDER →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-8">
          <Link
            href="/"
            className="text-xs tracking-widest text-[#777] hover:text-black"
          >
            ← RETURN TO STOREFRONT
          </Link>
        </div>
      </div>
    </main>
  );
}
