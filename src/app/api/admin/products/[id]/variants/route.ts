import { z } from "zod";

import { getAdminContext } from "@/lib/supabase/admin-auth";

const uuidSchema = z.string().uuid();

const variantSchema = z.object({
  sku: z.string().trim().max(80).nullable(),
  size: z.string().trim().max(40).nullable(),
  color: z.string().trim().max(60).nullable(),
  stockQuantity: z.number().int().min(0).max(1000000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminContext();

  if (!admin) {
    return Response.json(
      { error: "Administrator access required." },
      { status: 401 }
    );
  }

  const { id: productId } = await params;

  if (!uuidSchema.safeParse(productId).success) {
    return Response.json(
      { error: "Invalid product ID." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = variantSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid variant information." },
      { status: 400 }
    );
  }

  const supabase = admin.supabase;
  const input = parsed.data;

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id")
    .eq("id", productId)
    .maybeSingle();

  if (productError) {
    console.error("Variant product lookup failed:", productError.message);
    return Response.json(
      { error: "Unable to verify the product." },
      { status: 500 }
    );
  }

  if (!product) {
    return Response.json(
      { error: "Product not found." },
      { status: 404 }
    );
  }

  const { data: variant, error: variantError } = await supabase
    .from("product_variants")
    .insert({
      product_id: productId,
      sku: input.sku || null,
      size: input.size || null,
      color: input.color || null,
      is_active: true,
    })
    .select("id, sku, size, color")
    .single();

  if (variantError || !variant) {
    if (variantError?.code === "23505") {
      return Response.json(
        { error: "This variant SKU already exists." },
        { status: 409 }
      );
    }

    console.error("Variant creation failed:", variantError?.message);
    return Response.json(
      { error: "Unable to create product variant." },
      { status: 500 }
    );
  }

  const { error: inventoryError } = await supabase
    .from("inventory")
    .insert({
      variant_id: variant.id,
      stock_quantity: input.stockQuantity,
      reserved_quantity: 0,
    });

  if (inventoryError) {
    const { error: rollbackError } = await supabase
      .from("product_variants")
      .delete()
      .eq("id", variant.id);

    if (rollbackError) {
      console.error("Variant rollback failed:", rollbackError.message);
    }

    console.error("Initial inventory creation failed:", inventoryError.message);
    return Response.json(
      { error: "Unable to create the initial stock record." },
      { status: 500 }
    );
  }

  return Response.json(
    {
      message: "Variant and inventory created successfully.",
      variant,
      stockQuantity: input.stockQuantity,
    },
    { status: 201 }
  );
}
