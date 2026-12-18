
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  ArrowLeft,
  Package,
  Search,
  Pencil,
} from "lucide-react";

import { requireAdmin } from "@/lib/supabase/admin-auth";
import { ProductStatusButton } from "@/components/admin/product-status-button";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

type SearchParams = {
  q?: string | string[];
  status?: string | string[];
  category?: string | string[];
};

type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  price: number;
  status: "draft" | "active" | "archived";
  is_featured: boolean;
  product_images: {
    storage_path: string;
    is_primary: boolean;
    sort_order: number;
  }[] | null;
  categories:
    | { name: string; slug: string }
    | { name: string; slug: string }[]
    | null;
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();

  const searchValue = Array.isArray(params.q) ? params.q[0] : params.q;
  const statusValue = Array.isArray(params.status)
    ? params.status[0]
    : params.status;
  const categoryValue = Array.isArray(params.category)
    ? params.category[0]
    : params.category;

  const [categoryResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug")
      .order("sort_order"),
  ]);

  const categories = categoryResult.data ?? [];

  let query = supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      sku,
      price,
      status,
      is_featured,
      categories(name, slug),
      product_images(storage_path, is_primary, sort_order)
    `)
    .order("created_at", { ascending: false });

  const search = searchValue?.trim();
  const validStatuses = ["active", "draft", "archived"];

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  if (
    statusValue &&
    validStatuses.includes(statusValue)
  ) {
    query = query.eq("status", statusValue);
  }

  if (categoryValue) {
    query = query.eq("categories.slug", categoryValue);
  }

  const { data, error } = await query;

  const products = (data ?? []) as unknown as AdminProduct[];

  const publishedCount = products.filter(
    (item) => item.status === "active"
  ).length;

  const draftCount = products.filter(
    (item) => item.status === "draft"
  ).length;

  const archivedCount = products.filter(
    (item) => item.status === "archived"
  ).length;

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

        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-[10px] tracking-[0.3em] text-[#999]">
              STORE INVENTORY
            </p>

            <h1 className="mt-3 font-editorial text-5xl">
              Products.
            </h1>

            <p className="mt-3 text-sm text-[#777]">
              Manage your shop&apos;s online catalogue.
            </p>
          </div>

          <Link
            href="/admin/products/new"
            className="flex items-center gap-3 bg-black px-6 py-4 text-[10px] tracking-[0.2em] text-white hover:bg-[#333]"
          >
            <Plus size={16} />
            ADD PRODUCT
          </Link>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            ["PUBLISHED", publishedCount],
            ["DRAFTS", draftCount],
            ["ARCHIVED", archivedCount],
          ].map(([label, value]) => (
            <div
              key={label}
              className="border border-[#e5e3dd] bg-white p-5"
            >
              <p className="text-[9px] tracking-widest text-[#999]">
                {label}
              </p>

              <p className="mt-3 font-editorial text-4xl">
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* Search and filters */}
        <form
          action="/admin/products"
          method="GET"
          className="mb-6 grid gap-3 border border-[#e5e3dd] bg-white p-5 md:grid-cols-4"
        >
          <label className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999]"
            />

            <input
              name="q"
              defaultValue={searchValue ?? ""}
              placeholder="Search product..."
              className="w-full border border-[#dedbd5] py-3 pl-10 pr-3 text-sm"
            />
          </label>

          <select
            name="status"
            defaultValue={statusValue ?? ""}
            className="border border-[#dedbd5] bg-white px-4 py-3 text-sm"
          >
            <option value="">All statuses</option>
            <option value="active">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            name="category"
            defaultValue={categoryValue ?? ""}
            className="border border-[#dedbd5] bg-white px-4 py-3 text-sm"
          >
            <option value="">All categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 bg-black px-4 py-3 text-[10px] tracking-widest text-white"
            >
              FILTER
            </button>

            <Link
              href="/admin/products"
              className="flex items-center border border-[#dedbd5] px-4 text-[10px] tracking-widest"
            >
              RESET
            </Link>
          </div>
        </form>

        <section className="overflow-hidden border border-[#e5e3dd] bg-white">
          <div className="flex items-center gap-3 border-b border-[#e5e3dd] p-6">
            <Package size={19} />
            <h2 className="font-medium">Product catalogue</h2>
            <span className="ml-auto text-xs text-[#999]">
              {products.length} results
            </span>
          </div>

          {error ? (
            <p className="p-8 text-sm text-red-700">
              Unable to retrieve products.
            </p>
          ) : products.length === 0 ? (
            <div className="p-14 text-center">
              <Package size={35} className="mx-auto text-[#aaa]" />

              <h3 className="mt-5 font-editorial text-3xl">
                No products found.
              </h3>

              <p className="mt-3 text-sm text-[#888]">
                Try another search or create a product.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-[#f8f8f6] text-[9px] tracking-widest text-[#888]">
                  <tr>
                    <th className="p-5">PRODUCT</th>
                    <th className="p-5">SKU</th>
                    <th className="p-5">CATEGORY</th>
                    <th className="p-5">PRICE</th>
                    <th className="p-5">STATUS</th>
                    <th className="p-5">VISIBILITY</th>
                    <th className="p-5">ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => {
                    const category = Array.isArray(product.categories)
                      ? product.categories[0]
                      : product.categories;

                    const images = [...(product.product_images ?? [])]
                      .sort(
                        (a, b) =>
                          Number(b.is_primary) - Number(a.is_primary) ||
                          a.sort_order - b.sort_order
                      );

                    const image = images[0];

                    const imageUrl = image
                      ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${image.storage_path}`
                      : "/images/product-placeholder.svg";

                    return (
                      <tr
                        key={product.id}
                        className="border-t border-[#eeeeeb]"
                      >
                        <td className="p-5">
                          <div className="flex items-center gap-4">
                            <div className="relative h-16 w-12 shrink-0 bg-[#eeece7]">
                              <Image
                                src={imageUrl}
                                alt={product.name}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            </div>

                            <div>
                              <p className="text-sm font-medium">
                                {product.name}
                              </p>

                              {product.is_featured && (
                                <p className="mt-1 text-[9px] tracking-widest text-[#999]">
                                  FEATURED
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="p-5 text-xs text-[#777]">
                          {product.sku || "—"}
                        </td>

                        <td className="p-5 text-xs">
                          {category?.name || "—"}
                        </td>

                        <td className="p-5 text-xs">
                          {formatPrice(Number(product.price))}
                        </td>

                        <td className="p-5">
                          <span
                            className={`inline-block px-3 py-2 text-[9px] tracking-widest ${
                              product.status === "active"
                                ? "bg-green-50 text-green-700"
                                : product.status === "draft"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {product.status.toUpperCase()}
                          </span>
                        </td>

                        <td className="p-5">
                          <ProductStatusButton
                            productId={product.id}
                            status={product.status}
                          />
                        </td>

                        <td className="p-5">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="inline-flex items-center gap-2 border border-black px-4 py-3 text-[9px] tracking-widest hover:bg-black hover:text-white"
                          >
                            <Pencil size={13} />
                            EDIT
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
