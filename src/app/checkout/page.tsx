
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";

import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

type CartLookupItem = {
  productId: string;
  variantId?: string;
  quantity: number;
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    image: string;
  } | null;
  variant: {
    id: string;
    size: string | null;
    color: string | null;
    availableQuantity: number;
  } | null;
  status:
    | "available"
    | "variant_required"
    | "variant_unavailable"
    | "insufficient_stock"
    | "product_unavailable";
};

type CheckoutConfirmation = {
  orderNumber: string;
  totalAmount: number;
};

export default function CheckoutPage() {
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);

  const checkoutToken = useRef<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance | null>(null);

  const [turnstileToken, setTurnstileToken] = useState("");

  const turnstileSiteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY;

  const [lines, setLines] = useState<CartLookupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] =
    useState<CheckoutConfirmation | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fulfillmentMethod, setFulfillmentMethod] =
    useState<"store_visit" | "home_delivery">("store_visit");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  useEffect(() => {
    if (!items.length) {
      return;
    }

    const controller = new AbortController();

    async function loadCart() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/cart/lookup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ items }),
          signal: controller.signal,
        });

        const result = (await response.json()) as {
          items?: CartLookupItem[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(
            result.error ?? "Unable to verify your shopping bag."
          );
        }

        setLines(result.items ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your shopping bag."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadCart();

    return () => controller.abort();
  }, [items]);

  const subtotal = lines.reduce(
    (total, line) =>
      total +
      (line.product ? line.product.price * line.quantity : 0),
    0
  );

  const canCheckout =
    !loading &&
    !submitting &&
    !error &&
    lines.length > 0 &&
    lines.every(
      (line) =>
        line.status === "available" &&
        line.product !== null &&
        line.variant !== null
    );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!canCheckout) {
      setError(
        "Please review your shopping bag and product availability."
      );
      return;
    }

    if (
      fulfillmentMethod === "home_delivery" &&
      deliveryAddress.trim().length < 5
    ) {
      setError("Please enter your complete delivery address.");
      return;
    }

    if (!turnstileToken) {
      setError("Please complete the security verification.");
      return;
    }

    setSubmitting(true);

    // Reuse this token when retrying a request whose outcome is uncertain.
    const token =
      checkoutToken.current ?? crypto.randomUUID();

    checkoutToken.current = token;

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          checkoutToken: token,
          turnstileToken,
          customer: {
            name,
            phone,
            email,
          },
          fulfillmentMethod,
          deliveryAddress:
            fulfillmentMethod === "home_delivery"
              ? deliveryAddress
              : undefined,
          customerNote,
          items: lines.map((line) => ({
            variantId: line.variant!.id,
            quantity: line.quantity,
          })),
        }),
      });

      const result = (await response.json()) as {
        success?: boolean;
        error?: string;
        order?: {
          orderNumber: string;
          totalAmount: number;
        };
      };

      if (
        !response.ok ||
        !result.success ||
        !result.order?.orderNumber
      ) {
        throw new Error(
          result.error ?? "Unable to complete your order."
        );
      }

      setConfirmation({
        orderNumber: result.order.orderNumber,
        totalAmount: Number(result.order.totalAmount),
      });

      clearCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Order submission failed. Please try again."
      );
    } finally {
      setSubmitting(false);
      setTurnstileToken("");
      turnstileRef.current?.reset();
    }
  }

  if (confirmation) {
    return (
      <main className="container-main min-h-[70vh] py-20">
        <div className="mx-auto max-w-xl border border-[#e5e3dd] bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-green-700 text-2xl text-green-700">
            ✓
          </div>

          <p className="mt-8 text-xs tracking-[0.3em] text-[#888]">
            ORDER RECEIVED
          </p>

          <h1 className="mt-4 font-editorial text-4xl">
            Thank you for shopping with us.
          </h1>

          <p className="mt-5 text-sm leading-7 text-[#777]">
            Your order has been successfully recorded.
            Our team will contact you to confirm the details.
          </p>

          <div className="mt-9 border-y border-[#e5e3dd] py-6">
            <p className="text-xs tracking-widest text-[#888]">
              ORDER NUMBER
            </p>

            <p className="mt-3 text-xl font-semibold">
              {confirmation.orderNumber}
            </p>

            <p className="mt-5 text-xs text-[#888]">
              ORDER TOTAL
            </p>

            <p className="mt-2 text-2xl">
              {formatPrice(confirmation.totalAmount)}
            </p>
          </div>

          <p className="mt-6 text-xs leading-6 text-[#777]">
            Payment method: Pay at Shop.
            <br />
            Your order is pending store confirmation.
          </p>

          <Link
            href="/shop"
            className="mt-9 block bg-black px-6 py-4 text-xs tracking-widest text-white hover:bg-[#333]"
          >
            CONTINUE SHOPPING
          </Link>
        </div>
      </main>
    );
  }

  if (loading && items.length > 0) {
    return (
      <main className="container-main min-h-[60vh] py-20">
        <p className="text-center text-sm text-[#777]">
          Checking your shopping bag...
        </p>
      </main>
    );
  }

  return (
    <main className="container-main min-h-[70vh] py-16">
      <p className="mb-3 text-xs tracking-[0.3em] text-[#888]">
        FAMILY SHOPPING CENTRE
      </p>

      <h1 className="mb-10 font-editorial text-5xl">
        Checkout.
      </h1>

      {!items.length ? (
        <div className="border-y border-[#ddd] py-12 text-center">
          <p className="text-sm text-[#666]">
            Your shopping bag is empty.
          </p>

          <Link
            href="/shop"
            className="mt-6 inline-block bg-black px-7 py-4 text-xs tracking-widest text-white"
          >
            EXPLORE THE SHOP
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid gap-12 lg:grid-cols-[1fr_360px]"
        >
          <div className="space-y-12">
            <section>
              <h2 className="mb-6 font-editorial text-3xl">
                Customer details
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-xs tracking-widest">
                    FULL NAME *
                  </span>

                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full border border-[#ddd] bg-white px-4 py-4 text-sm outline-none focus:border-black"
                    placeholder="Enter your full name"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-xs tracking-widest">
                    PHONE NUMBER *
                  </span>

                  <input
                    required
                    type="tel"
                    minLength={7}
                    maxLength={20}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className="w-full border border-[#ddd] bg-white px-4 py-4 text-sm outline-none focus:border-black"
                    placeholder="+977..."
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-xs tracking-widest">
                    EMAIL (OPTIONAL)
                  </span>

                  <input
                    type="email"
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full border border-[#ddd] bg-white px-4 py-4 text-sm outline-none focus:border-black"
                    placeholder="your@email.com"
                  />
                </label>
              </div>
            </section>

            <section>
              <h2 className="mb-6 font-editorial text-3xl">
                Fulfilment method
              </h2>

              <div className="space-y-3">
                <label className="flex cursor-pointer gap-4 border border-[#ddd] bg-white p-5">
                  <input
                    type="radio"
                    name="fulfillment"
                    value="store_visit"
                    checked={fulfillmentMethod === "store_visit"}
                    onChange={() => setFulfillmentMethod("store_visit")}
                  />

                  <span>
                    <strong className="block text-sm">
                      Store pickup
                    </strong>

                    <span className="mt-1 block text-xs text-[#777]">
                      Visit Family Shopping Centre and pay at the shop.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer gap-4 border border-[#ddd] bg-white p-5">
                  <input
                    type="radio"
                    name="fulfillment"
                    value="home_delivery"
                    checked={fulfillmentMethod === "home_delivery"}
                    onChange={() => setFulfillmentMethod("home_delivery")}
                  />

                  <span>
                    <strong className="block text-sm">
                      Home delivery
                    </strong>

                    <span className="mt-1 block text-xs text-[#777]">
                      Provide your delivery address.
                    </span>
                  </span>
                </label>
              </div>

              {fulfillmentMethod === "home_delivery" && (
                <label className="mt-5 block">
                  <span className="mb-2 block text-xs tracking-widest">
                    COMPLETE DELIVERY ADDRESS *
                  </span>

                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    rows={4}
                    value={deliveryAddress}
                    onChange={(event) =>
                      setDeliveryAddress(event.target.value)
                    }
                    className="w-full resize-y border border-[#ddd] bg-white px-4 py-4 text-sm outline-none focus:border-black"
                    placeholder="Street, town, district, province and postal code"
                  />
                </label>
              )}
            </section>

            <section>
              <h2 className="mb-6 font-editorial text-3xl">
                Payment method
              </h2>

              <div className="border border-black bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-black">
                    <span className="h-2.5 w-2.5 rounded-full bg-black" />
                  </span>

                  <strong className="text-sm">
                    Pay at Shop
                  </strong>
                </div>

                <p className="ml-8 mt-2 text-xs leading-6 text-[#777]">
                  Payment is made directly at the physical store.
                  eSewa and bank transfer are not yet available for checkout.
                </p>
              </div>
            </section>

            <section>
              <label className="block">
                <span className="mb-2 block text-xs tracking-widest">
                  ORDER NOTE (OPTIONAL)
                </span>

                <textarea
                  rows={3}
                  maxLength={500}
                  value={customerNote}
                  onChange={(event) => setCustomerNote(event.target.value)}
                  className="w-full border border-[#ddd] bg-white px-4 py-4 text-sm outline-none focus:border-black"
                  placeholder="Any additional information for our team"
                />
              </label>
            </section>
          </div>

          <aside className="h-fit border border-[#ddd] bg-white p-6">
            <h2 className="font-editorial text-2xl">
              Your order
            </h2>

            <div className="mt-6 divide-y divide-[#eee]">
              {lines.map((line) => (
                <div
                  key={line.variantId ?? line.productId}
                  className="py-4"
                >
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="text-sm">
                        {line.product?.name ?? "Unavailable product"}
                      </p>

                      <p className="mt-1 text-xs text-[#888]">
                        {line.variant
                          ? [
                              line.variant.size
                                ? `Size: ${line.variant.size}`
                                : "",
                              line.variant.color
                                ? `Colour: ${line.variant.color}`
                                : "",
                            ]
                                .filter(Boolean)
                                .join(" · ")
                          : "Variant unavailable"}
                      </p>

                      <p className="mt-1 text-xs text-[#888]">
                        Quantity: {line.quantity}
                      </p>
                    </div>

                    <p className="whitespace-nowrap text-sm">
                      {line.product
                        ? formatPrice(line.product.price * line.quantity)
                        : "—"}
                    </p>
                  </div>

                  {line.status !== "available" && (
                    <p className="mt-2 text-xs text-red-700">
                      {line.status === "insufficient_stock"
                        ? "Insufficient stock. Update your cart."
                        : "This product or variant is unavailable."}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-[#ddd] pt-5">
              <div className="flex justify-between text-sm">
                <span>Product subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <p className="mt-3 text-xs leading-5 text-[#888]">
                Any applicable delivery fee will be confirmed by the store
                separately and is not included in this subtotal.
              </p>

              <div className="mt-5 flex justify-between border-t border-[#eee] pt-5">
                <span className="text-sm">Order total</span>
                <strong className="text-lg">
                  {formatPrice(subtotal)}
                </strong>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-5 border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800"
              >
                {error}
              </p>
            )}

            <div className="mt-7 border-t border-[#eee] pt-6">
              <p className="mb-4 text-[10px] tracking-[0.2em]">
                SECURITY VERIFICATION
              </p>

              {turnstileSiteKey ? (
                <Turnstile
                  ref={turnstileRef}
                  siteKey={turnstileSiteKey}
                  options={{
                    action: "checkout",
                    theme: "light",
                    refreshExpired: "manual",
                  }}
                  onSuccess={(token) => {
                    setTurnstileToken(token);
                    setError("");
                  }}
                  onExpire={() => {
                    setTurnstileToken("");
                    setError("Security check expired. Please verify again.");
                  }}
                  onError={() => {
                    setTurnstileToken("");
                    setError("Security check failed to load. Please retry.");
                  }}
                />
              ) : (
                <p role="alert" className="text-xs text-red-700">
                  Security verification is not configured.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!canCheckout || !turnstileToken}
              className="mt-7 w-full bg-black px-5 py-4 text-xs tracking-widest text-white transition-colors hover:bg-[#333] disabled:cursor-not-allowed disabled:bg-[#999]"
            >
              {submitting
                ? "PLACING YOUR ORDER..."
                : !turnstileToken
                  ? "COMPLETE SECURITY CHECK"
                  : "PLACE ORDER"}
            </button>

            <Link
              href="/cart"
              className="mt-5 block text-center text-xs tracking-widest underline"
            >
              RETURN TO SHOPPING BAG
            </Link>

            <p className="mt-5 text-center text-[10px] leading-5 text-[#888]">
              Your order will be subject to store confirmation.
            </p>
          </aside>
        </form>
      )}
    </main>
  );
}
