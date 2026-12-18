import { z } from "zod";

import { getAdminContext } from "@/lib/supabase/admin-auth";

const uuidSchema = z.string().uuid();

const updateSchema = z.object({
  sku: z.string().trim().max(80).nullable(),
  size: z.string().trim().max(40).nullable(),
  color: z.string().trim().max(60).nullable(),
  stockQuantity: z.number().int().min(0).max(1000000),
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
      { error: "Invalid variant ID." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid inventory information." },
      { status: 400 }
    );
  }

  const supabase = admin.supabase;
  const input = parsed.data;

  const { data: existingVariant, error: lookupError } = await supabase
    .from("product_variants")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (lookupError) {
    console.error("Variant lookup failed:", lookupError.message);
    return Response.json(
      { error: "Unable to verify the product variant." },
      { status: 500 }
    );
  }

  if (!existingVariant) {
    return Response.json(
      { error: "Variant not found." },
      { status: 404 }
    );
  }

  const { data: existingInventory, error: inventoryLookupError } =
    await supabase
      .from("inventory")
      .select("reserved_quantity")
      .eq("variant_id", id)
      .maybeSingle();

  if (inventoryLookupError) {
    console.error("Inventory lookup failed:", inventoryLookupError.message);
    return Response.json(
      { error: "Unable to read current inventory." },
      { status: 500 }
    );
  }

  const reservedQuantity = existingInventory?.reserved_quantity ?? 0;

  if (input.stockQuantity < reservedQuantity) {
    return Response.json(
      {
        error: `Total stock cannot be below the ${reservedQuantity} reserved units.`,
      },
      { status: 400 }
    );
  }

  const { error: variantError } = await supabase
    .from("product_variants")
    .update({
      sku: input.sku || null,
      size: input.size || null,
      color: input.color || null,
    })
    .eq("id", id);

  if (variantError) {
    return Response.json(
      {
        error:
          variantError.code === "23505"
            ? "This variant SKU already exists."
            : "Unable to update variant details.",
      },
      { status: variantError.code === "23505" ? 409 : 500 }
    );
  }

  const updatedAt = new Date().toISOString();
  const { error: stockError } = existingInventory
    ? await supabase
        .from("inventory")
        .update({
          stock_quantity: input.stockQuantity,
          updated_at: updatedAt,
        })
        .eq("variant_id", id)
    : await supabase
        .from("inventory")
        .insert({
          variant_id: id,
          stock_quantity: input.stockQuantity,
          reserved_quantity: reservedQuantity,
          updated_at: updatedAt,
        });

  if (stockError) {
    console.error("Stock update failed:", stockError.message);
    return Response.json(
      {
        error:
          "Variant details saved, but stock could not be updated. Retry the stock update.",
      },
      { status: 500 }
    );
  }

  return Response.json({
    message: "Inventory updated successfully.",
    stockQuantity: input.stockQuantity,
    reservedQuantity,
    availableQuantity: input.stockQuantity - reservedQuantity,
  });
}
