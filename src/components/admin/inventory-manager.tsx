
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Save,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

type Variant = {
  id: string;
  sku: string | null;
  size: string | null;
  color: string | null;
  stockQuantity: number;
  reservedQuantity: number;
  isActive: boolean;
};

type InventoryProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
  category: string;
  variants: Variant[];
};

type VariantDraft = {
  sku: string;
  size: string;
  color: string;
  stockQuantity: string;
};

const inputClass =
  "w-full min-w-0 border border-[#dedbd5] bg-white px-3 py-3 text-xs outline-none focus:border-black";

function VariantRow({
  variant,
}: {
  variant: Variant;
}) {
  const router = useRouter();

  const [sku, setSku] = useState(variant.sku ?? "");
  const [size, setSize] = useState(variant.size ?? "");
  const [color, setColor] = useState(variant.color ?? "");
  const [stock, setStock] = useState(
    String(variant.stockQuantity)
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const available =
    variant.stockQuantity - variant.reservedQuantity;

  async function saveVariant() {
    const stockQuantity = Number(stock);

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity < variant.reservedQuantity
    ) {
      setError(
        `Stock cannot be below ${variant.reservedQuantity} reserved units.`
      );
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/variants/${variant.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sku: sku.trim() || null,
            size: size.trim() || null,
            color: color.trim() || null,
            stockQuantity,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Inventory update failed."
        );
      }

      setMessage("Saved successfully.");
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Save failed."
      );
    } finally {
      setLoading(false);
    }
  }

  const changed =
    sku !== (variant.sku ?? "") ||
    size !== (variant.size ?? "") ||
    color !== (variant.color ?? "") ||
    Number(stock) !== variant.stockQuantity;

  return (
    <div className="border-t border-[#eae8e2] p-5">

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[9px] tracking-[0.2em] text-[#999]">
          VARIANT {variant.id.slice(0, 8).toUpperCase()}
        </p>

        {available === 0 ? (
          <span className="flex items-center gap-1 text-[9px] tracking-widest text-red-600">
            <AlertTriangle size={13} />
            OUT OF STOCK
          </span>
        ) : available <= 3 ? (
          <span className="flex items-center gap-1 text-[9px] tracking-widest text-amber-700">
            <AlertTriangle size={13} />
            LOW STOCK
          </span>
        ) : (
          <span className="flex items-center gap-1 text-[9px] tracking-widest text-green-700">
            <CheckCircle2 size={13} />
            IN STOCK
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">

        <label className="text-[9px] tracking-widest">
          SIZE
          <input
            value={size}
            onChange={(event) => setSize(event.target.value)}
            placeholder="M"
            maxLength={40}
            className={inputClass}
          />
        </label>

        <label className="text-[9px] tracking-widest">
          COLOUR
          <input
            value={color}
            onChange={(event) => setColor(event.target.value)}
            placeholder="Black"
            maxLength={60}
            className={inputClass}
          />
        </label>

        <label className="text-[9px] tracking-widest">
          VARIANT SKU
          <input
            value={sku}
            onChange={(event) => setSku(event.target.value)}
            placeholder="FSC-M-BLK"
            maxLength={80}
            className={inputClass}
          />
        </label>

        <label className="text-[9px] tracking-widest">
          TOTAL STOCK
          <input
            type="number"
            min={variant.reservedQuantity}
            step="1"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            className={inputClass}
          />
        </label>

        <div className="flex flex-col justify-end">
          <p className="mb-2 text-[9px] tracking-widest text-[#999]">
            AVAILABLE / RESERVED
          </p>
          <p className="py-3 text-sm font-medium tabular-nums">
            {available} / {variant.reservedQuantity}
          </p>
        </div>

      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

        {error ? (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        ) : (
          <p className="text-xs text-green-700">{message}</p>
        )}

        <button
          type="button"
          onClick={saveVariant}
          disabled={loading || !changed}
          className="flex items-center gap-2 bg-black px-5 py-3 text-[9px] tracking-widest text-white transition-colors hover:bg-[#333] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Save size={13} />
          {loading ? "SAVING..." : "SAVE STOCK"}
        </button>

      </div>

    </div>
  );
}

function AddVariant({
  product,
}: {
  product: InventoryProduct;
}) {
  const router = useRouter();

  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<VariantDraft>({
    sku: "",
    size: "",
    color: "",
    stockQuantity: "0",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createVariant() {
    setError("");

    const stockQuantity = Number(draft.stockQuantity);

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 0 ||
      stockQuantity > 1000000
    ) {
      setError("Enter a valid non-negative stock quantity.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}/variants`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sku: draft.sku.trim() || null,
            size: draft.size.trim() || null,
            color: draft.color.trim() || null,
            stockQuantity,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to add variant.");
      }

      setDraft({
        sku: "",
        size: "",
        color: "",
        stockQuantity: "0",
      });

      setExpanded(false);
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add variant."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!expanded) {
    return (
      <div className="border-t border-dashed border-[#e5e3dd] p-5">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex items-center gap-2 text-[10px] tracking-widest hover:text-[#888]"
        >
          <Plus size={15} />
          ADD SIZE / COLOUR VARIANT
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-[#e5e3dd] bg-[#faf9f6] p-5">
      <p className="mb-4 text-[10px] tracking-widest">
        NEW VARIANT
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

        {(
          [
            ["size", "Size", "M"],
            ["color", "Colour", "Black"],
            ["sku", "SKU", "FSC-001"],
            ["stockQuantity", "Initial stock", "10"],
          ] as const
        ).map(([field, label, placeholder]) => (
          <label
            key={field}
            className="text-[9px] tracking-widest"
          >
            {label.toUpperCase()}

            <input
              type={field === "stockQuantity" ? "number" : "text"}
              min={field === "stockQuantity" ? "0" : undefined}
              value={draft[field]}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  [field]: event.target.value,
                }))
              }
              placeholder={placeholder}
              className={inputClass}
            />
          </label>
        ))}

      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="px-4 py-3 text-[9px] tracking-widest"
        >
          CANCEL
        </button>

        <button
          type="button"
          onClick={createVariant}
          disabled={loading}
          className="bg-black px-5 py-3 text-[9px] tracking-widest text-white disabled:opacity-50"
        >
          {loading ? "ADDING..." : "CREATE VARIANT"}
        </button>
      </div>
    </div>
  );
}

export function InventoryManager({
  products,
}: {
  products: InventoryProduct[];
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) =>
      [
        product.name,
        product.slug,
        product.category,
        ...product.variants.flatMap((variant) => [
          variant.sku ?? "",
          variant.size ?? "",
          variant.color ?? "",
        ]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [products, search]);

  const totalVariants = products.reduce(
    (sum, product) =>
      sum + product.variants.filter((variant) => variant.isActive).length,
    0
  );

  const totalStock = products.reduce(
    (sum, product) =>
      sum +
      product.variants.reduce(
        (variantSum, variant) =>
          variantSum +
          (variant.isActive ? variant.stockQuantity : 0),
        0
      ),
    0
  );

  const lowStockCount = products.reduce(
    (sum, product) =>
      sum +
      product.variants.filter((variant) => {
        const available =
          variant.stockQuantity - variant.reservedQuantity;

        return variant.isActive && available > 0 && available <= 3;
      }).length,
    0
  );

  return (
    <div>

      {/* Inventory statistics */}
      <div className="mb-7 grid gap-4 sm:grid-cols-3">

        {[
          ["ACTIVE VARIANTS", totalVariants],
          ["TOTAL STOCK UNITS", totalStock],
          ["LOW-STOCK VARIANTS", lowStockCount],
        ].map(([label, value]) => (
          <div
            key={label}
            className="border border-[#e5e3dd] bg-white p-6"
          >
            <p className="text-[9px] tracking-widest text-[#999]">
              {label}
            </p>
            <p className="mt-3 font-editorial text-4xl tabular-nums">
              {value}
            </p>
          </div>
        ))}

      </div>

      {/* Search */}
      <div className="mb-7 flex items-center border border-[#e5e3dd] bg-white px-4">
        <Search size={17} className="text-[#999]" />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products, sizes, colours or SKU..."
          className="w-full bg-transparent px-4 py-4 text-sm outline-none"
        />
      </div>

      {/* Inventory products */}
      <div className="space-y-5">

        {filtered.map((product) => (
          <section
            key={product.id}
            className="overflow-hidden border border-[#e5e3dd] bg-white"
          >

            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#f8f7f3] p-5 sm:p-6">

              <div>
                <h2 className="font-editorial text-2xl">
                  {product.name}
                </h2>

                <p className="mt-2 text-[10px] text-[#888]">
                  {product.category} · {product.status.toUpperCase()}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[9px] tracking-widest text-[#999]">
                  VARIANTS
                </p>

                <p className="mt-1 text-xl tabular-nums">
                  {product.variants.length}
                </p>
              </div>

            </div>

            {product.variants.length === 0 ? (
              <div className="p-6 text-sm text-[#888]">
                No sizes, colours or stock records have been configured.
              </div>
            ) : (
              product.variants.map((variant) => (
                <VariantRow
                  key={variant.id}
                  variant={variant}
                />
              ))
            )}

            <AddVariant product={product} />

          </section>
        ))}

        {filtered.length === 0 && (
          <div className="bg-white p-12 text-center text-sm text-[#888]">
            No matching products found.
          </div>
        )}

      </div>

    </div>
  );
}
