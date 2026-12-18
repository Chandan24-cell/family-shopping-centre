import type { Metadata } from "next";
import { ProductGrid } from "@/components/product-card";
import { getProducts } from "@/lib/supabase/catalog";

export const metadata: Metadata = {
  title: "Shop",
  description: "Explore the Family Shopping Centre collection.",
};

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const products = await getProducts();

  return (
    <main className="container-main min-h-[60vh] py-16">
      <p className="mb-3 text-xs tracking-[0.3em] text-[#888]">
        THE COLLECTION
      </p>
      <h1 className="mb-4 font-editorial text-5xl md:text-6xl">
        Shop all.
      </h1>
      <p className="mb-10 text-sm text-[#777]">
        Discover clothing, accessories and everyday favourites.
      </p>
      <ProductGrid items={products} />
    </main>
  );
}
