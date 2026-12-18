
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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
    compareAtPrice?: number;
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

export default function CartPage() {
  const items = useCartStore((state) => state.items);
  const remove = useCartStore((state) => state.remove);
  const setQuantity = useCartStore((state) => state.setQuantity);

  const [lines, setLines] = useState<CartLookupItem[]>([]);
  const [loadedItemsKey, setLoadedItemsKey] = useState("");
  const [errorItemsKey, setErrorItemsKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!items.length) {
      return;
    }

    const itemsKey = JSON.stringify(items);
    const controller = new AbortController();

    async function loadCart() {
      setLoading(true);
      setError("");
      setErrorItemsKey("");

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
          throw new Error(result.error ?? "Unable to load your shopping bag.");
        }

        setLines(result.items ?? []);
        setLoadedItemsKey(itemsKey);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your shopping bag."
        );
        setErrorItemsKey(itemsKey);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadCart();

    return () => controller.abort();
  }, [items]);

  const itemsKey = JSON.stringify(items);
  const currentLines = loadedItemsKey === itemsKey ? lines : [];
  const currentError = errorItemsKey === itemsKey ? error : "";
  const isLoading =
    items.length > 0 &&
    (loading ||
      (loadedItemsKey !== itemsKey && errorItemsKey !== itemsKey));

  const subtotal = currentLines.reduce(
    (sum, line) =>
      sum + (line.product ? line.product.price * line.quantity : 0),
    0
  );

  const canOrder =
    !isLoading &&
    !currentError &&
    items.length > 0 &&
    currentLines.length > 0 &&
    currentLines.every(
      (line) =>
        line.status === "available" &&
        line.product !== null &&
        line.variant !== null
    );

  function getStatusMessage(line: CartLookupItem) {
    switch (line.status) {
      case "variant_required":
        return "Please select product options on the product page.";

      case "variant_unavailable":
        return "This selected variant is no longer available.";

      case "insufficient_stock":
        return `Only ${line.variant?.availableQuantity ?? 0} units are currently available. Reduce your quantity.`;

      case "product_unavailable":
        return "This product is no longer available.";

      default:
        return "In stock";
    }
  }

  return (
    <main className="container-main min-h-[60vh] py-16">
      <p className="mb-3 text-xs tracking-[0.3em] text-[#888]">
        YOUR SELECTION
      </p>

      <h1 className="mb-10 font-editorial text-5xl">
        Shopping bag
      </h1>

      {currentError && items.length > 0 && (
        <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {currentError}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ml-3 underline"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && (
        <p className="mb-6 text-sm text-[#777]">
          Checking products and availability...
        </p>
      )}

      {!items.length ? (
        <div className="border-y border-[#ddd] py-12 text-center">
          <p className="text-sm text-[#666]">
            Your bag is empty.
          </p>

          <Link
            href="/shop"
            className="mt-6 inline-block bg-black px-7 py-4 text-xs tracking-widest text-white"
          >
            EXPLORE THE SHOP
          </Link>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-[1fr_320px]">
          <div className="divide-y divide-[#ddd]">
            {currentLines.map((line) => {
              const product = line.product;
              const variant = line.variant;
              const identifier = line.variantId ?? line.productId;
              const canIncrease =
                variant !== null &&
                line.quantity < variant.availableQuantity &&
                line.quantity < 50;

              return (
                <div
                  key={identifier}
                  className="flex gap-5 py-6"
                >
                  <div className="w-24 shrink-0 bg-[#eee] sm:w-32">
                    <div
                      className="aspect-[4/5] bg-cover bg-center"
                      style={{
                        backgroundImage: `url('${product?.image ?? "/images/product-placeholder.svg"}')`,
                      }}
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between sm:flex-row">
                    <div>
                      {product ? (
                        <Link
                          href={`/product/${product.slug}`}
                          className="text-sm hover:underline"
                        >
                          {product.name}
                        </Link>
                      ) : (
                        <p className="text-sm">
                          Unavailable product
                        </p>
                      )}

                      {product && (
                        <p className="mt-2 text-sm text-[#777]">
                          {formatPrice(product.price)}
                        </p>
                      )}

                      {variant && (
                        <p className="mt-2 text-xs text-[#777]">
                          {[
                            variant.size
                              ? `Size: ${variant.size}`
                              : "",
                            variant.color
                              ? `Colour: ${variant.color}`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}

                      <p
                        className={`mt-3 text-xs ${
                          line.status === "available"
                            ? "text-[#54815b]"
                            : "text-red-700"
                        }`}
                      >
                        {getStatusMessage(line)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-3 sm:mt-0">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={line.quantity <= 1}
                        onClick={() =>
                          setQuantity(identifier, line.quantity - 1)
                        }
                        className="border px-2 py-1 disabled:opacity-30"
                      >
                        −
                      </button>

                      <span className="min-w-5 text-center text-sm">
                        {line.quantity}
                      </span>

                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={!canIncrease}
                        onClick={() =>
                          setQuantity(identifier, line.quantity + 1)
                        }
                        className="border px-2 py-1 disabled:opacity-30"
                      >
                        +
                      </button>

                      <button
                        type="button"
                        onClick={() => remove(identifier)}
                        className="ml-2 text-xs underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="h-fit border border-[#ddd] p-6">
            <h2 className="mb-6 font-editorial text-2xl">
              Order summary
            </h2>

            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <p className="mt-3 text-xs leading-5 text-[#777]">
              Delivery and payment details will be confirmed by our team.
            </p>

            {canOrder ? (
              <Link
                href="/checkout"
                className="mt-6 block bg-black px-5 py-4 text-center text-xs tracking-widest text-white"
              >
                PROCEED TO CHECKOUT
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="mt-6 w-full cursor-not-allowed bg-[#999] px-5 py-4 text-center text-xs tracking-widest text-white"
              >
                {isLoading
                  ? "CHECKING AVAILABILITY"
                  : "REVIEW YOUR BAG"}
              </button>
            )}

            <Link
              href="/shop"
              className="mt-5 block text-center text-xs tracking-widest underline"
            >
              CONTINUE SHOPPING
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
