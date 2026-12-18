
"use client";

import { useState } from "react";
import type { ProductVariant } from "@/config/store";
import { useCartStore } from "@/stores/cart-store";

type AddToCartButtonProps = {
  productId: string;
  variants: ProductVariant[];
};

export function AddToCartButton({
  productId,
  variants,
}: AddToCartButtonProps) {
  const add = useCartStore((state) => state.add);

  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [added, setAdded] = useState(false);

  const sizes = Array.from(
    new Set(
      variants
        .map((variant) => variant.size)
        .filter((value): value is string => Boolean(value))
    )
  );

  const colors = Array.from(
    new Set(
      variants
        .map((variant) => variant.color)
        .filter((value): value is string => Boolean(value))
    )
  );

  const hasSize = sizes.length > 0;
  const hasColor = colors.length > 0;

  const selectedVariant = variants.find((variant) => {
    const sizeMatches = hasSize
      ? variant.size === selectedSize
      : !variant.size;

    const colorMatches = hasColor
      ? variant.color === selectedColor
      : !variant.color;

    return sizeMatches && colorMatches;
  });

  const canAdd =
    selectedVariant !== undefined &&
    selectedVariant.availableQuantity > 0;

  function isSizeAvailable(size: string) {
    return variants.some(
      (variant) =>
        variant.size === size &&
        variant.availableQuantity > 0
    );
  }

  function isColorAvailable(color: string) {
    return variants.some(
      (variant) =>
        variant.color === color &&
        (!hasSize || !selectedSize || variant.size === selectedSize) &&
        variant.availableQuantity > 0
    );
  }

  function handleAdd() {
    if (!selectedVariant || !canAdd) return;

    add(productId, selectedVariant.id);
    setAdded(true);
  }

  if (!variants.length) {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-6 text-[#888]">
          Product options and stock have not been configured yet.
          Please contact our store for availability.
        </p>

        <button
          type="button"
          disabled
          className="w-full cursor-not-allowed bg-[#999] px-8 py-4 text-xs tracking-[0.2em] text-white"
        >
          CURRENTLY UNAVAILABLE
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {hasSize && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] tracking-[0.2em]">
              SELECT SIZE
            </p>

            {selectedSize && (
              <span className="text-xs text-[#777]">
                Selected: {selectedSize.toUpperCase()}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const available = isSizeAvailable(size);
              const selected = selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={!available}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedSize(size);
                    setSelectedColor("");
                    setAdded(false);
                  }}
                  className={`min-w-12 border px-4 py-3 text-xs transition-colors ${
                    selected
                      ? "border-black bg-black text-white"
                      : "border-[#ddd] bg-white text-black hover:border-black"
                  } ${
                    !available
                      ? "cursor-not-allowed opacity-30 line-through"
                      : ""
                  }`}
                >
                  {size.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasColor && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] tracking-[0.2em]">
              SELECT COLOUR
            </p>

            {selectedColor && (
              <span className="text-xs capitalize text-[#777]">
                Selected: {selectedColor}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const available = isColorAvailable(color);
              const selected = selectedColor === color;

              return (
                <button
                  key={color}
                  type="button"
                  disabled={!available}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedColor(color);
                    setAdded(false);
                  }}
                  className={`border px-4 py-3 text-xs capitalize transition-colors ${
                    selected
                      ? "border-black bg-black text-white"
                      : "border-[#ddd] bg-white text-black hover:border-black"
                  } ${
                    !available
                      ? "cursor-not-allowed opacity-30 line-through"
                      : ""
                  }`}
                >
                  {color}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div aria-live="polite">
        {selectedVariant ? (
          selectedVariant.availableQuantity > 0 ? (
            <p className="text-xs text-[#54815b]">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#54815b]" />
              IN STOCK
            </p>
          ) : (
            <p className="text-xs text-red-700">
              OUT OF STOCK — Choose another option.
            </p>
          )
        ) : (
          <p className="text-xs text-[#888]">
            Please select the available product options.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        disabled={!canAdd}
        className={`w-full px-8 py-4 text-xs tracking-[0.2em] text-white transition-colors ${
          canAdd
            ? "bg-black hover:bg-[#333]"
            : "cursor-not-allowed bg-[#999]"
        }`}
      >
        {added
          ? "ADDED TO BAG"
          : canAdd
            ? "ADD TO BAG"
            : "SELECT OPTIONS"}
      </button>
    </div>
  );
}
