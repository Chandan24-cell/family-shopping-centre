
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { ArrowLeft, Save } from "lucide-react";

type Category = {
  id: string;
  name: string;
};

type InitialProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sku: string | null;
  category_id: string;
  price: number;
  compare_at_price: number | null;
  status: "draft" | "active" | "archived";
  is_featured: boolean;
  badge: string | null;
};

const inputClass =
  "mt-2 w-full border border-[#dedbd5] bg-white px-4 py-3 text-sm outline-none focus:border-black";

export function ProductEditForm({
  product,
  categories,
}: {
  product: InitialProduct;
  categories: Category[];
}) {
  const router = useRouter();

  const [name, setName] = useState(product.name);
  const [slug, setSlug] = useState(product.slug);
  const [description, setDescription] = useState(
    product.description ?? ""
  );
  const [sku, setSku] = useState(product.sku ?? "");
  const [categoryId, setCategoryId] = useState(product.category_id);
  const [price, setPrice] = useState(String(product.price));
  const [compareAtPrice, setCompareAtPrice] = useState(
    product.compare_at_price === null
      ? ""
      : String(product.compare_at_price)
  );
  const [status, setStatus] = useState<"draft" | "active">(
    product.status === "archived" ? "draft" : product.status
  );
  const [featured, setFeatured] = useState(product.is_featured);
  const [badge, setBadge] = useState(product.badge ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const sellingPrice = Number(price);
      const originalPrice = compareAtPrice.trim()
        ? Number(compareAtPrice)
        : null;

      if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
        throw new Error("Enter a valid selling price.");
      }

      if (
        originalPrice !== null &&
        (!Number.isFinite(originalPrice) ||
          originalPrice <= sellingPrice)
      ) {
        throw new Error(
          "Original price must exceed selling price."
        );
      }

      const response = await fetch(
        `/api/admin/products/${product.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            categoryId,
            name: name.trim(),
            slug: slug.trim(),
            description: description.trim(),
            sku: sku.trim() || null,
            price: sellingPrice,
            compareAtPrice: originalPrice,
            status,
            isFeatured: featured,
            badge: badge || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Product update failed."
        );
      }

      router.push("/admin/products");
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update product."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">

      <section className="border border-[#e5e3dd] bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-3xl">
          Product information
        </h2>

        <div className="mt-7 grid gap-6 md:grid-cols-2">

          <label className="text-xs tracking-widest">
            PRODUCT NAME *
            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </label>

          <label className="text-xs tracking-widest">
            PRODUCT SLUG *
            <input
              required
              maxLength={140}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              className={inputClass}
            />
          </label>

          <label className="text-xs tracking-widest">
            CATEGORY *
            <select
              required
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className={inputClass}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs tracking-widest">
            PRODUCT SKU
            <input
              maxLength={80}
              value={sku}
              onChange={(event) => setSku(event.target.value)}
              className={inputClass}
            />
          </label>

        </div>

        <label className="mt-6 block text-xs tracking-widest">
          DESCRIPTION
          <textarea
            rows={5}
            maxLength={5000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={inputClass}
          />
        </label>
      </section>

      <section className="border border-[#e5e3dd] bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-3xl">
          Pricing
        </h2>

        <p className="mt-2 text-xs text-[#888]">
          All prices are in NPR.
        </p>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">

          <label className="text-xs tracking-widest">
            SELLING PRICE *
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className={inputClass}
            />
          </label>

          <label className="text-xs tracking-widest">
            ORIGINAL PRICE
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={compareAtPrice}
              onChange={(event) =>
                setCompareAtPrice(event.target.value)
              }
              className={inputClass}
            />
          </label>

        </div>
      </section>

      <section className="border border-[#e5e3dd] bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-3xl">
          Publishing settings
        </h2>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">

          <label className="text-xs tracking-widest">
            PRODUCT STATUS
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as "draft" | "active")
              }
              className={inputClass}
            >
              <option value="draft">Draft — hidden from customers</option>
              <option value="active">Active — visible to customers</option>
            </select>
          </label>

          <label className="text-xs tracking-widest">
            PRODUCT BADGE
            <select
              value={badge}
              onChange={(event) => setBadge(event.target.value)}
              className={inputClass}
            >
              <option value="">No badge</option>
              <option value="NEW ARRIVAL">New Arrival</option>
              <option value="BESTSELLER">Bestseller</option>
              <option value="LIMITED">Limited</option>
            </select>
          </label>

        </div>

        <label className="mt-7 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={featured}
            onChange={(event) => setFeatured(event.target.checked)}
            className="h-4 w-4 accent-black"
          />
          Display as a featured product.
        </label>
      </section>

      {error && (
        <p role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-between gap-4">
        <Link
          href="/admin/products"
          className="flex items-center gap-2 px-4 py-3 text-xs tracking-widest text-[#777]"
        >
          <ArrowLeft size={15} />
          CANCEL
        </Link>

        <button
          disabled={loading}
          type="submit"
          className="flex items-center gap-3 bg-black px-8 py-4 text-[10px] tracking-widest text-white hover:bg-[#333] disabled:opacity-50"
        >
          <Save size={15} />
          {loading ? "SAVING..." : "SAVE CHANGES"}
        </button>
      </div>

    </form>
  );
}
