import Link from "next/link";
import {
  Package,
  ShoppingBag,
  Tags,
  AlertCircle,
  Boxes,
} from "lucide-react";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { AdminSignOut } from "./admin-sign-out";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { supabase, profile } = await requireAdmin();

  const [
    productsResult,
    categoriesResult,
    ordersResult,
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("categories")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("orders")
      .select("id", { count: "exact", head: true }),
  ]);

  const queryError =
    productsResult.error ||
    categoriesResult.error ||
    ordersResult.error;

  const stats = [
    {
      label: "TOTAL PRODUCTS",
      value: productsResult.count ?? 0,
      icon: Package,
    },
    {
      label: "CATEGORIES",
      value: categoriesResult.count ?? 0,
      icon: Tags,
    },
    {
      label: "CUSTOMER ORDERS",
      value: ordersResult.count ?? 0,
      icon: ShoppingBag,
    },
  ];

  return (
    <main className="min-h-screen bg-[#f5f4f0]">

      <header className="bg-[#111] px-5 py-6 text-white sm:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">

          <div>
            <p className="font-editorial text-2xl">
              FAMILY
            </p>

            <p className="mt-1 text-[8px] tracking-[0.3em] text-white/60">
              SHOPPING CENTRE · ADMINISTRATION
            </p>
          </div>

          <AdminSignOut />

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-10">

        <div className="mb-10">
          <p className="text-[10px] tracking-[0.3em] text-[#999]">
            STORE MANAGEMENT
          </p>

          <h1 className="mt-3 font-editorial text-5xl">
            Dashboard.
          </h1>

          <p className="mt-3 text-sm text-[#777]">
            Welcome, {profile.full_name || profile.email || "Administrator"}.
          </p>
        </div>

        {queryError && (
          <div
            role="alert"
            className="mb-8 flex gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={18} />
            Unable to load all dashboard statistics.
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {stats.map((stat) => (
            <div
              key={stat.label}
              className="border border-[#e5e3dd] bg-white p-7"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] tracking-[0.2em] text-[#888]">
                  {stat.label}
                </p>

                <stat.icon size={21} strokeWidth={1.4} />
              </div>

              <p className="mt-7 font-editorial text-5xl">
                {stat.value}
              </p>
            </div>
          ))}

        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/admin/products"
            className="flex items-center gap-3 bg-black px-6 py-4 text-[10px] tracking-widest text-white hover:bg-[#333]"
          >
            MANAGE PRODUCTS →
          </Link>

          <Link
            href="/admin/products/new"
            className="flex items-center gap-3 border border-black px-6 py-4 text-[10px] tracking-widest hover:bg-black hover:text-white"
          >
            + ADD NEW PRODUCT
          </Link>
        </div>

        <section className="mt-12 border border-[#e5e3dd] bg-white p-7">

          <p className="text-[10px] tracking-[0.25em] text-[#999]">
            MANAGEMENT
          </p>

          <h2 className="mt-3 font-editorial text-3xl">
            Your store operations
          </h2>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">

            <div className="border border-[#e5e3dd] p-5">
              <Package size={22} />

              <h3 className="mt-4 font-medium">
                Product management
              </h3>

              <p className="mt-2 text-xs leading-6 text-[#888]">
                Add products, photos, prices and stock.
              </p>

              <p className="mt-5 text-[9px] tracking-widest text-[#999]">
                NEXT IMPLEMENTATION STEP
              </p>
            </div>

            <div className="border border-[#e5e3dd] p-5">
              <ShoppingBag size={22} />

              <h3 className="mt-4 font-medium">
                Order management
              </h3>

              <p className="mt-2 text-xs leading-6 text-[#888]">
                Review customer enquiries and purchases.
              </p>

              <p className="mt-5 text-[9px] tracking-widest text-[#999]">
                NEXT IMPLEMENTATION STEP
              </p>
            </div>

            <div className="border border-[#e5e3dd] p-5">
              <Tags size={22} />

              <h3 className="mt-4 font-medium">
                Store configuration
              </h3>

              <p className="mt-2 text-xs leading-6 text-[#888]">
                Manage categories and shop information.
              </p>

              <p className="mt-5 text-[9px] tracking-widest text-[#999]">
                NEXT IMPLEMENTATION STEP
              </p>
            </div>

            <Link
              href="/admin/inventory"
              className="border border-[#e5e3dd] p-5 transition-colors hover:border-black hover:bg-[#faf9f6]"
            >
              <Boxes size={22} />

              <h3 className="mt-4 font-medium">
                Inventory Management
              </h3>

              <p className="mt-2 text-xs leading-6 text-[#888]">
                Manage sizes, colours and stock quantities.
              </p>
            </Link>

          </div>

        </section>

        <div className="mt-8">
          <Link
            href="/"
            className="text-xs tracking-widest text-[#777] hover:text-black"
          >
            ← RETURN TO STOREFRONT
          </Link>
        </div>

      </div>

    </main>
  );
}
