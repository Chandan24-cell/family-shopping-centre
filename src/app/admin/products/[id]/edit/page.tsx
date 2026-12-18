import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { ProductEditForm } from "@/components/admin/product-edit-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [productResult, categoryResult] = await Promise.all([
    supabase
      .from("products")
      .select(`
        id,
        name,
        slug,
        description,
        sku,
        category_id,
        price,
        compare_at_price,
        status,
        is_featured,
        badge
      `)
      .eq("id", id)
      .maybeSingle(),

    supabase
      .from("categories")
      .select("id, name")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  if (productResult.error || !productResult.data) {
    notFound();
  }

  if (categoryResult.error) {
    throw new Error("Unable to load product categories.");
  }

  const product = productResult.data;

  return (
    <main className="min-h-screen bg-[#f5f4f0]">
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-10">
        <Link
          href="/admin/products"
          className="mb-8 inline-flex items-center gap-2 text-xs tracking-widest text-[#777]"
        >
          <ArrowLeft size={15} />
          BACK TO PRODUCTS
        </Link>

        <div className="mb-10">
          <p className="text-[10px] tracking-[0.3em] text-[#999]">
            STORE INVENTORY
          </p>

          <h1 className="mt-3 font-editorial text-5xl">
            Edit product.
          </h1>

          <p className="mt-3 text-sm text-[#777]">
            Update the information for {product.name}.
          </p>
        </div>

        <ProductEditForm
          product={product}
          categories={categoryResult.data ?? []}
        />
      </div>
    </main>
  );
}
