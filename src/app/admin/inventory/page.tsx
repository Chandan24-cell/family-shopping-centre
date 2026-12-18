import Link from "next/link";
import { ArrowLeft, Boxes } from "lucide-react";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { InventoryManager } from "@/components/admin/inventory-manager";

export const dynamic = "force-dynamic";

type InventoryRow = {
  id: string;
  sku: string | null;
  size: string | null;
  color: string | null;
  is_active: boolean;
  inventory:
    | {
        stock_quantity: number;
        reserved_quantity: number;
      }
    | {
        stock_quantity: number;
        reserved_quantity: number;
      }[]
    | null;
};

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  categories:
    | { name: string }
    | { name: string }[]
    | null;
  product_variants: InventoryRow[] | null;
};

export default async function InventoryPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      status,
      categories(name),
      product_variants(
        id,
        sku,
        size,
        color,
        is_active,
        inventory(
          stock_quantity,
          reserved_quantity
        )
      )
    `)
    .order("name");

  if (error) {
    console.error("Inventory query failed:", error.message);
    throw new Error("Unable to load inventory.");
  }

  const products = ((data ?? []) as unknown as ProductRow[]).map((product) => {
    const category = Array.isArray(product.categories)
      ? product.categories[0]
      : product.categories;

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      status: product.status,
      category: category?.name ?? "Uncategorized",
      variants: (product.product_variants ?? []).map((variant) => {
        const inventory = Array.isArray(variant.inventory)
          ? variant.inventory[0]
          : variant.inventory;

        return {
          id: variant.id,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          isActive: variant.is_active,
          stockQuantity: inventory?.stock_quantity ?? 0,
          reservedQuantity: inventory?.reserved_quantity ?? 0,
        };
      }),
    };
  });

  return (
    <main className="min-h-screen bg-[#f5f4f0]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-10">
        <Link
          href="/admin"
          className="mb-8 inline-flex items-center gap-2 text-xs tracking-widest text-[#777]"
        >
          <ArrowLeft size={15} />
          DASHBOARD
        </Link>

        <div className="mb-10">
          <p className="text-[10px] tracking-[0.3em] text-[#999]">
            STORE OPERATIONS
          </p>

          <h1 className="mt-3 font-editorial text-5xl">
            Inventory.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-[#777]">
            Manage the stock of your physical and online store. Update
            quantities whenever products are sold or restocked.
          </p>
        </div>

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border border-[#e5e3dd] bg-white p-5">
          <div className="flex items-center gap-3">
            <Boxes size={22} />
            <div>
              <p className="text-sm font-medium">Inventory control</p>
              <p className="mt-1 text-xs text-[#888]">
                Stock is managed separately for each variant.
              </p>
            </div>
          </div>

          <Link
            href="/admin/products"
            className="text-[10px] tracking-widest underline underline-offset-4"
          >
            MANAGE PRODUCTS →
          </Link>
        </div>

        <InventoryManager products={products} />
      </div>
    </main>
  );
}
