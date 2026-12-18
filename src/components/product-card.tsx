
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Eye,
  ShoppingBag,
  X,
} from "lucide-react";

import { products, type Product } from "@/config/store";
import { formatPrice } from "@/lib/utils";
import { useWishlistStore } from "@/stores/wishlist-store";

function QuickView({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        initial={{ opacity: 0, y: 25, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ duration: 0.25 }}
        className="relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-[#f8f8f6] md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm"
        >
          <X size={18} />
        </button>

        <div className="relative min-h-[300px] bg-[#eae8e2]">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col justify-center p-7 md:p-10">
          <p className="text-[9px] tracking-[0.3em] text-[#888]">
            QUICK PRODUCT VIEW
          </p>

          <h2
            id="quick-view-title"
            className="mt-5 font-editorial text-4xl leading-tight"
          >
            {product.name}
          </h2>

          <p className="mt-4 text-lg">
            {formatPrice(product.price)}
          </p>

          {product.compareAtPrice &&
            product.compareAtPrice > product.price && (
              <p className="mt-1 text-sm text-[#999] line-through">
                {formatPrice(product.compareAtPrice)}
              </p>
            )}

          <p className="mt-6 text-sm leading-7 text-[#777]">
            {product.description}
          </p>

          <Link
            href={`/product/${product.slug}`}
            onClick={onClose}
            className="mt-9 flex items-center justify-center gap-3 bg-black px-6 py-4 text-[10px] tracking-[0.2em] text-white transition-colors hover:bg-[#333]"
          >
            <ShoppingBag size={16} />
            SELECT SIZE &amp; COLOUR
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ProductCard({
  product,
}: {
  product: Product;
}) {
  const isWishlisted = useWishlistStore((state) =>
    state.ids.includes(product.id)
  );

  const toggleWishlist = useWishlistStore(
    (state) => state.toggle
  );

  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const hasDiscount =
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;

  const secondImage = product.images?.[1];

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.5 }}
        className="group min-w-0"
      >
        {/* Product photography */}
        <div className="relative overflow-hidden bg-[#eeece7]">

          <Link
            href={`/product/${product.slug}`}
            className="relative block aspect-[4/5] overflow-hidden"
          >
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />

            {secondImage && (
              <Image
                src={secondImage}
                alt={`${product.name} alternate view`}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
          </Link>

          {/* Product badge */}
          {(product.badge || product.featured || hasDiscount) && (
            <div className="absolute left-3 top-3 flex flex-col gap-2">
              {hasDiscount && (
                <span className="bg-black px-3 py-2 text-[8px] tracking-widest text-white">
                  SALE
                </span>
              )}

              {!hasDiscount && product.badge && (
                <span className="bg-white px-3 py-2 text-[8px] tracking-widest text-black">
                  {product.badge}
                </span>
              )}

              {!hasDiscount && !product.badge && product.featured && (
                <span className="bg-white px-3 py-2 text-[8px] tracking-widest text-black">
                  FEATURED
                </span>
              )}
            </div>
          )}

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={
              isWishlisted
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            aria-pressed={isWishlisted}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition-transform hover:scale-110"
          >
            <Heart
              size={17}
              fill={isWishlisted ? "#111111" : "none"}
              strokeWidth={1.5}
            />
          </button>

          {/* Quick view */}
          <div className="absolute inset-x-3 bottom-3 hidden translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:block">
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              className="flex w-full items-center justify-center gap-2 bg-white/95 py-3 text-[9px] tracking-[0.2em] text-black backdrop-blur hover:bg-black hover:text-white"
            >
              <Eye size={14} />
              QUICK VIEW
            </button>
          </div>

          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            aria-label={`Quick view ${product.name}`}
            className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-md sm:hidden"
          >
            <Eye size={17} />
          </button>

        </div>

        {/* Product information */}
        <div className="flex items-start justify-between gap-2 py-4">

          <div className="min-w-0">
            <Link
              href={`/product/${product.slug}`}
              className="text-sm font-medium hover:underline"
            >
              {product.name}
            </Link>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-sm">
                {formatPrice(product.price)}
              </span>

              {hasDiscount && (
                <span className="text-xs text-[#999] line-through">
                  {formatPrice(product.compareAtPrice!)}
                </span>
              )}
            </div>
          </div>

          <Link
            href={`/product/${product.slug}`}
            aria-label={`Select options for ${product.name}`}
            className="shrink-0 border border-black px-3 py-2 text-[9px] tracking-widest transition-colors hover:bg-black hover:text-white"
          >
            SELECT OPTIONS
          </Link>

        </div>

      </motion.article>

      {/* Quick view dialog */}
      <AnimatePresence>
        {quickViewOpen && (
          <QuickView
            product={product}
            onClose={() => setQuickViewOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

export function ProductGrid({
  items = products,
}: {
  items?: Product[];
}) {
  if (!items.length) {
    return (
      <p className="py-10 text-center text-sm text-[#777]">
        No products found in this collection yet.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
