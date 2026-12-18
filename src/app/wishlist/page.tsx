"use client";

import Link from "next/link";
import { Heart, ArrowRight, Trash2 } from "lucide-react";

import { products } from "@/config/store";
import { ProductGrid } from "@/components/product-card";
import { useWishlistStore } from "@/stores/wishlist-store";

export default function WishlistPage() {
  const ids = useWishlistStore((state) => state.ids);
  const clear = useWishlistStore((state) => state.clear);

  const savedProducts = products.filter((product) =>
    ids.includes(product.id)
  );

  return (
    <main className="container-main min-h-[60vh] py-16">
      <div className="mb-4 flex items-center gap-3 text-[#999]">
        <Heart size={17} />
        <p className="text-[10px] tracking-[0.3em]">
          YOUR PERSONAL COLLECTION
        </p>
      </div>

      <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-editorial text-5xl md:text-6xl">
            Your wishlist.
          </h1>
          <p className="mt-4 text-sm text-[#777]">
            {savedProducts.length} saved{" "}
            {savedProducts.length === 1 ? "item" : "items"}
          </p>
        </div>

        {savedProducts.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="flex items-center gap-2 border-b border-black pb-2 text-[10px] tracking-widest hover:text-[#888]"
          >
            <Trash2 size={14} />
            CLEAR WISHLIST
          </button>
        )}
      </div>

      {savedProducts.length > 0 ? (
        <ProductGrid items={savedProducts} />
      ) : (
        <div className="flex min-h-[360px] flex-col items-center justify-center bg-[#f0efeb] px-5 text-center">
          <Heart size={35} strokeWidth={1} />
          <h2 className="mt-7 font-editorial text-3xl">
            Nothing saved yet.
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-7 text-[#777]">
            Explore our collections and save the products
            you love. They&apos;ll be waiting for you here.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex items-center gap-3 bg-black px-8 py-4 text-[10px] tracking-[0.2em] text-white transition-colors hover:bg-[#333]"
          >
            EXPLORE SHOP
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </main>
  );
}
