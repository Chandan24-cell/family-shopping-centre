import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const { supabase } = await requireAdmin();

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order");

  if (error) {
    throw new Error("Unable to load product categories.");
  }

  return (
    <main className="min-h-screen bg-[#f5f4f0]">
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-10">
        <Link
          href="/admin/products"
          className="mb-8 inline-flex items-center gap-2 text-xs tracking-widest text-[#777] hover:text-black"
        >
          <ArrowLeft size={15} />
          BACK TO PRODUCTS
        </Link>

        <div className="mb-10">
          <p className="text-[10px] tracking-[0.3em] text-[#999]">
            STORE INVENTORY
          </p>
          <h1 className="mt-3 font-editorial text-5xl">
            Add a product.
          </h1>
          <p className="mt-4 text-sm text-[#777]">
            Add your shop products to the Family Shopping Centre online
            catalogue.
          </p>
        </div>

        {categories && categories.length > 0 ? (
          <ProductForm categories={categories} />
        ) : (
          <p className="border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
            No active categories are available. Activate a category first.
          </p>
        )}
      </div>
    </main>
  );
}
