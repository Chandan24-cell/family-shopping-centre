
import Link from "next/link";
import { getCategories, getProducts } from "@/lib/supabase/catalog";
import { ProductGrid } from "@/components/product-card";
import {
  HomeHero,
  CategoryShowcase,
  StoreVisit,
} from "@/components/home/home-experience";
import { LocationSection } from "@/components/home/location-section";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredProducts, categoryRows] = await Promise.all([
    getProducts({ featuredOnly: true }),
    getCategories(),
  ]);

  const categories = categoryRows.map((category) => ({
    slug: category.slug,
    name: category.name,
    description: category.description ?? "",
    number: String(category.sort_order).padStart(2, "0"),
  }));

  return (
    <main className="min-h-screen">

      <HomeHero />

      {/* Featured products */}
      <section className="container-main section-spacing">

        <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-4 text-[10px] tracking-[0.35em] text-[#999]">
              CURATED FOR YOUR EVERYDAY
            </p>

            <h2 className="font-editorial text-5xl md:text-6xl">
              Featured pieces.
            </h2>

            <p className="mt-4 text-sm text-[#777]">
              Discover our selected favourites.
            </p>
          </div>

          <Link
            href="/shop"
            className="border-b border-black pb-2 text-[10px] tracking-[0.2em] transition-opacity hover:opacity-50"
          >
            SHOP ALL PRODUCTS →
          </Link>
        </div>

        <ProductGrid items={featuredProducts} />

      </section>

      <CategoryShowcase categories={categories} />

      <StoreVisit />

      <LocationSection />

    </main>
  );
}
