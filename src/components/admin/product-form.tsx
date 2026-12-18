
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { ProductImagePicker } from "@/components/admin/product-image-picker";

type Category = {
  id: string;
  name: string;
};

type VariantDraft = {
  id: string;
  sku: string;
  size: string;
  color: string;
  stockQuantity: string;
};

function createVariant(id = crypto.randomUUID()): VariantDraft {
  return {
    id,
    sku: "",
    size: "",
    color: "",
    stockQuantity: "0",
  };
}

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const inputClass =
  "mt-2 w-full border border-[#dedbd5] bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-black";

export function ProductForm({
  categories,
}: {
  categories: Category[];
}) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [categoryId, setCategoryId] = useState(
    categories[0]?.id ?? ""
  );

  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");

  const [status, setStatus] = useState<"draft" | "active">(
    "active"
  );

  const [featured, setFeatured] = useState(false);
  const [badge, setBadge] = useState("");

  const [files, setFiles] = useState<File[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([
    createVariant("initial-variant"),
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateVariant(
    id: string,
    field: keyof Omit<VariantDraft, "id">,
    value: string
  ) {
    setVariants((current) =>
      current.map((variant) =>
        variant.id === id
          ? { ...variant, [field]: value }
          : variant
      )
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (files.length > 8) {
        throw new Error("Upload a maximum of 8 images per product.");
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      for (const file of files) {
        if (!allowedTypes.includes(file.type)) {
          throw new Error(`Unsupported image format: ${file.name}`);
        }

        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 5 MB limit.`);
        }
      }

      if (!categoryId) {
        throw new Error("Select a product category.");
      }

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
          "Original price must be higher than selling price."
        );
      }

      if (variants.some(
        (variant) =>
          !Number.isInteger(Number(variant.stockQuantity)) ||
          Number(variant.stockQuantity) < 0
      )) {
        throw new Error("Enter valid stock quantities.");
      }

      // Upload selected images first.
      const uploadedImages: {
        storagePath: string;
        altText: string;
      }[] = [];

      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Image upload failed.");
        }

        uploadedImages.push({
          storagePath: result.path,
          altText: name,
        });
      }

      // Create product and related database records.
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          categoryId,
          name: name.trim(),
          slug,
          description: description.trim(),
          sku: sku.trim() || null,
          price: sellingPrice,
          compareAtPrice: originalPrice,
          status,
          isFeatured: featured,
          badge: badge || null,
          images: uploadedImages,
          variants: variants.map((variant) => ({
            sku: variant.sku.trim() || null,
            size: variant.size.trim() || null,
            color: variant.color.trim() || null,
            stockQuantity: Number(variant.stockQuantity),
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Product creation failed."
        );
      }

      setSuccess("Product successfully created.");

      router.push("/admin/products");
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-9">

      {/* Basic information */}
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
              onChange={(event) => {
                setName(event.target.value);

                if (!slugEdited) {
                  setSlug(createSlug(event.target.value));
                }
              }}
              className={inputClass}
              placeholder="Classic Cotton Shirt"
            />
          </label>

          <label className="text-xs tracking-widest">
            PRODUCT SLUG *
            <input
              required
              maxLength={140}
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(createSlug(event.target.value));
              }}
              className={inputClass}
              placeholder="classic-cotton-shirt"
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
            SKU
            <input
              maxLength={80}
              value={sku}
              onChange={(event) => setSku(event.target.value)}
              className={inputClass}
              placeholder="FSC-MEN-001"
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
            placeholder="Describe your product..."
          />
        </label>
      </section>

      {/* Pricing */}
      <section className="border border-[#e5e3dd] bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-3xl">
          Pricing
        </h2>

        <p className="mt-2 text-xs text-[#888]">
          All prices are in Nepalese Rupees (NPR).
        </p>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">

          <label className="text-xs tracking-widest">
            SELLING PRICE (NPR) *
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className={inputClass}
              placeholder="2490"
            />
          </label>

          <label className="text-xs tracking-widest">
            ORIGINAL PRICE (OPTIONAL)
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={compareAtPrice}
              onChange={(event) =>
                setCompareAtPrice(event.target.value)
              }
              className={inputClass}
              placeholder="2990"
            />
          </label>

        </div>
      </section>

      {/* Advanced product photography */}
      <ProductImagePicker onChange={setFiles} />

      {/* Variants */}
      <section className="border border-[#e5e3dd] bg-white p-6 sm:p-8">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl">
              Sizes, colours and stock
            </h2>
            <p className="mt-2 text-xs text-[#888]">
              Create a separate inventory entry for each variant.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setVariants((current) => [
                ...current,
                createVariant(),
              ])
            }
            className="flex items-center gap-2 border border-black px-4 py-3 text-[10px] tracking-widest hover:bg-black hover:text-white"
          >
            <Plus size={15} />
            ADD VARIANT
          </button>
        </div>

        <div className="mt-7 space-y-5">

          {variants.map((variant, index) => (
            <div
              key={variant.id}
              className="border border-[#e5e3dd] p-5"
            >

              <div className="mb-5 flex items-center justify-between">
                <p className="text-[10px] tracking-widest">
                  VARIANT {index + 1}
                </p>

                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((current) =>
                        current.filter((item) => item.id !== variant.id)
                      )
                    }
                    aria-label={`Remove variant ${index + 1}`}
                    className="text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <label className="text-xs">
                  SIZE
                  <input
                    value={variant.size}
                    onChange={(event) =>
                      updateVariant(variant.id, "size", event.target.value)
                    }
                    className={inputClass}
                    placeholder="L"
                  />
                </label>

                <label className="text-xs">
                  COLOUR
                  <input
                    value={variant.color}
                    onChange={(event) =>
                      updateVariant(variant.id, "color", event.target.value)
                    }
                    className={inputClass}
                    placeholder="Black"
                  />
                </label>

                <label className="text-xs">
                  SKU
                  <input
                    value={variant.sku}
                    onChange={(event) =>
                      updateVariant(variant.id, "sku", event.target.value)
                    }
                    className={inputClass}
                    placeholder="FSC-M-L-BLK"
                  />
                </label>

                <label className="text-xs">
                  STOCK QUANTITY
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={variant.stockQuantity}
                    onChange={(event) =>
                      updateVariant(
                        variant.id,
                        "stockQuantity",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  />
                </label>

              </div>

            </div>
          ))}

        </div>
      </section>

      {/* Publishing options */}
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
              <option value="draft">Save as draft</option>
              <option value="active">Publish product</option>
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
          Show in featured products
        </label>
      </section>

      {/* Feedback */}
      {error && (
        <p role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          {success}
        </p>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="flex items-center gap-2 text-xs tracking-widest text-[#777]"
        >
          <ArrowLeft size={15} />
          CANCEL
        </button>

        <button
          type="submit"
          disabled={loading || categories.length === 0}
          className="flex items-center gap-3 bg-black px-8 py-4 text-[10px] tracking-[0.2em] text-white transition-colors hover:bg-[#333] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Upload size={15} />
          {loading ? "SAVING PRODUCT..." : "SAVE PRODUCT"}
        </button>

      </div>

    </form>
  );
}
