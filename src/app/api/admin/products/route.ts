import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/admin-auth";

const variantSchema = z.object({
  sku: z.string().trim().max(80).nullable(),
  size: z.string().trim().max(40).nullable(),
  color: z.string().trim().max(60).nullable(),
  stockQuantity: z.number().int().min(0).max(1000000),
});

const productSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  slug: z.string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(5000),
  sku: z.string().trim().max(80).nullable(),
  price: z.number().positive().max(99999999),
  compareAtPrice: z.number().positive().nullable(),
  status: z.enum(["draft", "active"]),
  isFeatured: z.boolean(),
  badge: z.enum([
    "NEW ARRIVAL",
    "BESTSELLER",
    "LIMITED",
  ]).nullable(),
  images: z.array(
    z.object({
      storagePath: z.string()
        .startsWith("products/")
        .max(500)
        .refine((path) => !path.includes("..")),
      altText: z.string().max(200),
    })
  ).max(8),
  variants: z.array(variantSchema).min(1).max(50),
}).superRefine((value, context) => {
  if (
    value.compareAtPrice !== null &&
    value.compareAtPrice <= value.price
  ) {
    context.addIssue({
      code: "custom",
      path: ["compareAtPrice"],
      message: "Original price must exceed selling price.",
    });
  }
});

export async function POST(request: Request) {
  const admin = await getAdminContext();

  if (!admin) {
    return Response.json(
      { error: "Administrator access required." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid product information.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = admin.supabase;
  const imagePaths = input.images.map((image) => image.storagePath);

  const cleanup = async (productId?: string) => {
    if (productId) {
      await supabase
        .from("products")
        .delete()
        .eq("id", productId);
    }

    if (imagePaths.length) {
      await supabase.storage
        .from("product-images")
        .remove(imagePaths);
    }
  };

  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      category_id: input.categoryId,
      name: input.name,
      slug: input.slug,
      description: input.description || null,
      sku: input.sku || null,
      price: input.price,
      compare_at_price: input.compareAtPrice,
      currency: "NPR",
      status: input.status,
      is_featured: input.isFeatured,
      badge: input.badge,
    })
    .select("id, slug")
    .single();

  if (productError || !product) {
    await cleanup();

    if (productError?.code === "23505") {
      return Response.json(
        { error: "This product slug or SKU already exists." },
        { status: 409 }
      );
    }

    console.error("Product creation failed:", {
      code: productError?.code,
      message: productError?.message,
    });

    return Response.json(
      { error: "Unable to create product." },
      { status: 500 }
    );
  }

  if (input.images.length) {
    const imageRows = input.images.map((image, index) => ({
      product_id: product.id,
      storage_path: image.storagePath,
      alt_text: image.altText,
      sort_order: index,
      is_primary: index === 0,
    }));

    const { error } = await supabase
      .from("product_images")
      .insert(imageRows);

    if (error) {
      await cleanup(product.id);
      console.error("Product image records failed:", error.message);

      return Response.json(
        { error: "Unable to save product images." },
        { status: 500 }
      );
    }
  }

  const variantRows = input.variants.map((variant) => ({
    product_id: product.id,
    sku: variant.sku || null,
    size: variant.size || null,
    color: variant.color || null,
    is_active: true,
  }));

  const { data: variants, error: variantError } = await supabase
    .from("product_variants")
    .insert(variantRows)
    .select("id");

  if (variantError || !variants) {
    await cleanup(product.id);
    return Response.json(
      { error: "Unable to save product variants." },
      { status: 500 }
    );
  }

  const inventoryRows = variants.map((variant, index) => ({
    variant_id: variant.id,
    stock_quantity: input.variants[index].stockQuantity,
    reserved_quantity: 0,
  }));

  const { error: inventoryError } = await supabase
    .from("inventory")
    .insert(inventoryRows);

  if (inventoryError) {
    await cleanup(product.id);
    console.error("Inventory creation failed:", inventoryError.message);

    return Response.json(
      { error: "Unable to save product inventory." },
      { status: 500 }
    );
  }

  return Response.json(
    {
      message: "Product created successfully.",
      productId: product.id,
      slug: product.slug,
    },
    { status: 201 }
  );
}
