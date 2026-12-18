
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  User,
  Package,
  CreditCard,
  Calendar,
} from "lucide-react";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { formatPrice } from "@/lib/utils";
import { OrderStatusControl } from "@/components/admin/order-status-control";

export const dynamic = "force-dynamic";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type OrderStatus =
  | "pending"
  | "awaiting_payment"
  | "payment_verification"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "completed"
  | "cancelled";

type OrderRecord = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  status: OrderStatus;
  fulfillment_method: "store_visit" | "home_delivery";
  delivery_address: string | null;
  payment_method: string;
  whatsapp_number: string | null;
  customer_note: string | null;
  currency: string;
  subtotal: number | string;
  discount: number | string;
  total_amount: number | string;
  created_at: string;
  updated_at: string;
};

type OrderItem = {
  id: string;
  product_name: string;
  product_sku: string | null;
  variant_label: string | null;
  unit_price: number | string;
  quantity: number;
  line_total: number | string;
};

type PaymentRecord = {
  id: string;
  provider: string;
  status: string;
  amount: number | string;
  currency: string;
  provider_transaction_id: string | null;
  bank_reference: string | null;
  paid_at: string | null;
  created_at: string;
};

function formatLabel(value: string) {
  return value.replaceAll("_", " ").toUpperCase();
}

function getStatusStyle(status: string) {
  switch (status) {
    case "pending":
    case "awaiting_payment":
    case "payment_verification":
      return "border-amber-200 bg-amber-50 text-amber-800";

    case "confirmed":
    case "preparing":
    case "ready_for_pickup":
      return "border-blue-200 bg-blue-50 text-blue-800";

    case "completed":
      return "border-green-200 bg-green-50 text-green-800";

    case "cancelled":
      return "border-red-200 bg-red-50 text-red-800";

    default:
      return "border-[#ddd] bg-[#f8f8f6] text-[#666]";
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!uuidRegex.test(id)) {
    notFound();
  }

  const { supabase } = await requireAdmin();

  const [orderResult, itemsResult, paymentsResult] =
    await Promise.all([
      supabase
        .from("orders")
        .select(`
          id,
          order_number,
          customer_name,
          customer_phone,
          customer_email,
          status,
          fulfillment_method,
          delivery_address,
          payment_method,
          whatsapp_number,
          customer_note,
          currency,
          subtotal,
          discount,
          total_amount,
          created_at,
          updated_at
        `)
        .eq("id", id)
        .maybeSingle(),

      supabase
        .from("order_items")
        .select(`
          id,
          product_name,
          product_sku,
          variant_label,
          unit_price,
          quantity,
          line_total
        `)
        .eq("order_id", id)
        .order("created_at"),

      supabase
        .from("payments")
        .select(`
          id,
          provider,
          status,
          amount,
          currency,
          provider_transaction_id,
          bank_reference,
          paid_at,
          created_at
        `)
        .eq("order_id", id)
        .order("created_at", { ascending: false }),
    ]);

  if (
    orderResult.error ||
    itemsResult.error ||
    paymentsResult.error
  ) {
    console.error("Order detail lookup failed:", {
      order: orderResult.error?.message,
      items: itemsResult.error?.message,
      payments: paymentsResult.error?.message,
    });

    throw new Error("Unable to load order information.");
  }

  if (!orderResult.data) {
    notFound();
  }

  const order = orderResult.data as OrderRecord;
  const items = (itemsResult.data ?? []) as OrderItem[];
  const payments = (paymentsResult.data ?? []) as PaymentRecord[];

  return (
    <main className="min-h-screen bg-[#f5f4f0]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-10">
        <Link
          href="/admin/orders"
          className="mb-8 inline-flex items-center gap-2 text-xs tracking-widest text-[#777] hover:text-black"
        >
          <ArrowLeft size={15} />
          ALL ORDERS
        </Link>

        <div className="mb-10 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-[10px] tracking-[0.3em] text-[#999]">
              ORDER DETAILS
            </p>

            <h1 className="mt-3 font-editorial text-4xl sm:text-5xl">
              {order.order_number}
            </h1>

            <p className="mt-3 text-xs text-[#888]">
              Placed {formatDate(order.created_at)}
            </p>
          </div>

          <span
            className={`border px-4 py-2 text-[10px] tracking-widest ${getStatusStyle(order.status)}`}
          >
            {formatLabel(order.status)}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <section className="border border-[#e5e3dd] bg-white">
              <div className="flex items-center gap-3 border-b border-[#eee] p-6">
                <Package size={20} />
                <h2 className="font-editorial text-2xl">
                  Purchased items
                </h2>
              </div>

              {items.length === 0 ? (
                <p className="p-6 text-sm text-[#888]">
                  No item records found for this order.
                </p>
              ) : (
                <div className="divide-y divide-[#eee]">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap justify-between gap-5 p-6"
                    >
                      <div>
                        <h3 className="text-sm font-medium">
                          {item.product_name}
                        </h3>

                        {item.variant_label && (
                          <p className="mt-2 text-xs text-[#777]">
                            Variant: {item.variant_label}
                          </p>
                        )}

                        {item.product_sku && (
                          <p className="mt-1 text-[10px] text-[#999]">
                            SKU: {item.product_sku}
                          </p>
                        )}

                        <p className="mt-2 text-xs text-[#888]">
                          {formatPrice(Number(item.unit_price))} ×{" "}
                          {item.quantity}
                        </p>
                      </div>

                      <p className="text-sm font-medium">
                        {formatPrice(Number(item.line_total))}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-[#eee] bg-[#faf9f6] p-6">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>{formatPrice(Number(order.subtotal))}</span>
                </div>

                <div className="mt-3 flex justify-between text-sm">
                  <span>Discount</span>
                  <span>{formatPrice(Number(order.discount))}</span>
                </div>

                <div className="mt-5 flex justify-between border-t border-[#ddd] pt-5">
                  <strong className="text-sm">Order total</strong>
                  <strong className="text-xl">
                    {formatPrice(Number(order.total_amount))}
                  </strong>
                </div>
              </div>
            </section>

            <section className="border border-[#e5e3dd] bg-white p-6">
              <div className="flex items-center gap-3">
                <User size={20} />
                <h2 className="font-editorial text-2xl">
                  Customer information
                </h2>
              </div>

              <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <dt className="text-[9px] tracking-widest text-[#999]">
                    CUSTOMER NAME
                  </dt>
                  <dd className="mt-2 text-sm">
                    {order.customer_name}
                  </dd>
                </div>

                <div>
                  <dt className="text-[9px] tracking-widest text-[#999]">
                    PHONE NUMBER
                  </dt>
                  <dd className="mt-2 text-sm">
                    <a
                      href={`tel:${order.customer_phone}`}
                      className="underline"
                    >
                      {order.customer_phone}
                    </a>
                  </dd>
                </div>

                <div>
                  <dt className="text-[9px] tracking-widest text-[#999]">
                    EMAIL
                  </dt>
                  <dd className="mt-2 text-sm">
                    {order.customer_email || "Not provided"}
                  </dd>
                </div>

                <div>
                  <dt className="text-[9px] tracking-widest text-[#999]">
                    WHATSAPP CONTACT
                  </dt>
                  <dd className="mt-2 text-sm">
                    {order.whatsapp_number || order.customer_phone}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="border border-[#e5e3dd] bg-white p-6">
              <div className="flex items-center gap-3">
                <MapPin size={20} />
                <h2 className="font-editorial text-2xl">
                  Fulfilment
                </h2>
              </div>

              <p className="mt-6 text-sm">
                {order.fulfillment_method === "store_visit"
                  ? "Store pickup"
                  : "Home delivery"}
              </p>

              {order.delivery_address && (
                <p className="mt-3 text-sm leading-7 text-[#777]">
                  {order.delivery_address}
                </p>
              )}

              {order.customer_note && (
                <div className="mt-6 border-t border-[#eee] pt-5">
                  <p className="text-[9px] tracking-widest text-[#999]">
                    CUSTOMER NOTE
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[#666]">
                    {order.customer_note}
                  </p>
                </div>
              )}
            </section>

            <section className="border border-[#e5e3dd] bg-white p-6">
              <div className="flex items-center gap-3">
                <CreditCard size={20} />
                <h2 className="font-editorial text-2xl">
                  Payment records
                </h2>
              </div>

              <p className="mt-5 text-xs text-[#777]">
                Selected method: {formatLabel(order.payment_method)}
              </p>

              {payments.length === 0 ? (
                <p className="mt-5 text-sm text-[#888]">
                  No payment records found.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-[#eee]">
                  {payments.map((payment) => (
                    <div key={payment.id} className="py-4">
                      <div className="flex flex-wrap justify-between gap-3">
                        <p className="text-sm">
                          {formatLabel(payment.provider)}
                        </p>
                        <strong className="text-sm">
                          {formatPrice(Number(payment.amount))}
                        </strong>
                      </div>

                      <p className="mt-2 text-xs text-[#888]">
                        Payment status: {formatLabel(payment.status)}
                      </p>

                      {payment.paid_at && (
                        <p className="mt-1 text-xs text-[#888]">
                          Paid: {formatDate(payment.paid_at)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="h-fit border border-[#e5e3dd] bg-white p-6">
            <p className="text-[10px] tracking-[0.25em] text-[#999]">
              ORDER MANAGEMENT
            </p>

            <h2 className="mt-3 font-editorial text-2xl">
              Update status.
            </h2>

            <p className="mt-3 text-xs leading-6 text-[#777]">
              Changes are applied through the protected database
              transaction. Cancelling releases reserved stock.
              Completing deducts sold stock.
            </p>

            <div className="mt-7">
              <OrderStatusControl
                orderId={order.id}
                status={order.status}
              />
            </div>

            <div className="mt-8 border-t border-[#eee] pt-6">
              <div className="flex items-center gap-2 text-[#888]">
                <Calendar size={15} />
                <p className="text-[9px] tracking-widest">
                  LAST UPDATED
                </p>
              </div>

              <p className="mt-2 text-xs text-[#777]">
                {formatDate(order.updated_at)}
              </p>
            </div>
          </aside>
        </div>

        <div className="mt-8">
          <Link
            href="/admin/orders"
            className="text-xs tracking-widest text-[#777] hover:text-black"
          >
            ← RETURN TO ORDERS
          </Link>
        </div>
      </div>
    </main>
  );
}
