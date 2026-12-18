import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product-card";
import {
  getCategoryBySlug,
  getProducts,
} from "@/lib/supabase/catalog";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const items = await getProducts({ categorySlug: slug });

  return (
    <main className="container-main min-h-[60vh] py-16">
      <p className="mb-3 text-xs tracking-[0.3em] text-[#888]">
        COLLECTION {String(category.sort_order).padStart(2, "0")}
      </p>
      <h1 className="mb-4 font-editorial text-5xl md:text-6xl">
        {category.name}
      </h1>
      <p className="mb-10 text-sm text-[#777]">
        {category.description}
      </p>
      <ProductGrid items={items} />
    </main>
  );
}
