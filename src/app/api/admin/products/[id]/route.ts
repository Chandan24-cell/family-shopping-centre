import { z } from "zod";

import { getAdminContext } from "@/lib/supabase/admin-auth";

const uuidSchema = z.string().uuid();

const statusSchema = z.object({
  status: z.enum(["draft", "active", "archived"]),
}).strict();

const updateSchema = z.object({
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
}).strict().superRefine((value, context) => {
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

export async function PATCH(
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

  const { id } = await params;

  if (!uuidSchema.safeParse(id).success) {
    return Response.json(
      { error: "Invalid product ID." },
      { status: 400 }
    );
  }

  const body: unknown = await request.json().catch(() => null);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const supabase = admin.supabase;
  const record = body as Record<string, unknown>;

  // Status-only update: publish, unpublish, archive, or restore.
  if (Object.keys(record).length === 1 && "status" in record) {
    const parsed = statusSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid product status." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("products")
      .update({
        status: parsed.data.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, name, slug, status")
      .maybeSingle();

    if (error) {
      console.error("Status update failed:", error.message);

      return Response.json(
        { error: "Unable to update product status." },
        { status: 500 }
      );
    }

    if (!data) {
      return Response.json(
        { error: "Product not found or update not permitted." },
        { status: 404 }
      );
    }

    return Response.json({
      message: "Product status updated.",
      product: data,
    });
  }

  // Full product information update.
  const parsed = updateSchema.safeParse(body);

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

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("id", input.categoryId)
    .eq("is_active", true)
    .maybeSingle();

  if (categoryError) {
    console.error("Product category lookup failed:", categoryError.message);

    return Response.json(
      { error: "Unable to verify the selected category." },
      { status: 500 }
    );
  }

  if (!category) {
    return Response.json(
      { error: "Selected category is not available." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      category_id: input.categoryId,
      name: input.name,
      slug: input.slug,
      description: input.description || null,
      sku: input.sku || null,
      price: input.price,
      compare_at_price: input.compareAtPrice,
      status: input.status,
      is_featured: input.isFeatured,
      badge: input.badge,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, name, slug, status")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "That product slug or SKU is already in use." },
        { status: 409 }
      );
    }

    console.error("Product update failed:", error.message);

    return Response.json(
      { error: "Unable to update product." },
      { status: 500 }
    );
  }

  if (!data) {
    return Response.json(
      { error: "Product not found or update not permitted." },
      { status: 404 }
    );
  }

  return Response.json({
    message: "Product updated successfully.",
    product: data,
  });
}
