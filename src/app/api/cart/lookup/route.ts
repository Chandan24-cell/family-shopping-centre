import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const cartLookupSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(100),
        variantId: z.string().uuid().optional(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .max(50),
});

type ProductImageRow = {
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
};

type CartProductRow = {
  id: string;
  slug: string;
  name: string;
  price: number | string;
  compare_at_price: number | string | null;
  product_images: ProductImageRow[] | null;
};

type PublicVariantRow = {
  variant_id: string;
  size: string | null;
  color: string | null;
  available_quantity: number;
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = cartLookupSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid cart information." },
      { status: 400 }
    );
  }

  const cartItems = parsed.data.items;

  if (!cartItems.length) {
    return Response.json({ items: [] });
  }

  const productIds = Array.from(
    new Set(
      cartItems
        .map((item) => item.productId)
        .filter((id) => uuidRegex.test(id))
    )
  );

  const supabase = await createClient();
  let productRows: CartProductRow[] = [];

  if (productIds.length) {
    const { data, error } = await supabase
      .from("products")
      .select(`
        id,
        slug,
        name,
        price,
        compare_at_price,
        product_images (
          storage_path,
          alt_text,
          sort_order,
          is_primary
        )
      `)
      .in("id", productIds)
      .eq("status", "active");

    if (error) {
      console.error("Cart product lookup failed:", error.message);

      return Response.json(
        { error: "Unable to load cart products." },
        { status: 500 }
      );
    }

    productRows = (data ?? []) as unknown as CartProductRow[];
  }

  const productMap = new Map(
    productRows.map((product) => [product.id, product])
  );
  const variantMap = new Map<string, PublicVariantRow[]>();

  for (const product of productRows) {
    const { data, error } = await supabase.rpc(
      "get_public_product_variants",
      {
        p_product_id: product.id,
      }
    );

    if (error) {
      console.error("Cart variant lookup failed:", error.message);

      return Response.json(
        { error: "Unable to verify product availability." },
        { status: 500 }
      );
    }

    variantMap.set(
      product.id,
      (data ?? []) as PublicVariantRow[]
    );
  }

  const items = cartItems.map((item) => {
    const product = productMap.get(item.productId);

    if (!product) {
      return {
        ...item,
        product: null,
        variant: null,
        status: "product_unavailable" as const,
      };
    }

    const images = [...(product.product_images ?? [])].sort(
      (a, b) =>
        Number(b.is_primary) - Number(a.is_primary) ||
        a.sort_order - b.sort_order
    );

    const imagePath = images[0]?.storage_path;
    const image = imagePath
      ? supabase.storage
          .from("product-images")
          .getPublicUrl(imagePath).data.publicUrl
      : "/images/product-placeholder.svg";

    const availableVariants = variantMap.get(product.id) ?? [];
    const selectedVariant = item.variantId
      ? availableVariants.find(
          (variant) => variant.variant_id === item.variantId
        )
      : undefined;

    let status:
      | "available"
      | "variant_required"
      | "variant_unavailable"
      | "insufficient_stock" = "available";

    if (!item.variantId) {
      status = "variant_required";
    } else if (!selectedVariant) {
      status = "variant_unavailable";
    } else if (
      Number(selectedVariant.available_quantity) < item.quantity
    ) {
      status = "insufficient_stock";
    }

    return {
      ...item,
      product: {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: Number(product.price),
        compareAtPrice:
          product.compare_at_price === null
            ? undefined
            : Number(product.compare_at_price),
        image,
      },
      variant: selectedVariant
        ? {
            id: selectedVariant.variant_id,
            size: selectedVariant.size,
            color: selectedVariant.color,
            availableQuantity: Number(
              selectedVariant.available_quantity
            ),
          }
        : null,
      status,
    };
  });

  return Response.json({ items });
}
