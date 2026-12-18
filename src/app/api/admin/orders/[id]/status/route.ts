
import { z } from "zod";

import { getAdminContext } from "@/lib/supabase/admin-auth";

const uuidSchema = z.string().uuid();

const statusSchema = z
  .object({
    status: z.enum([
      "confirmed",
      "preparing",
      "ready_for_pickup",
      "completed",
      "cancelled",
    ]),
  })
  .strict();

const databaseErrors: Record<
  string,
  { status: number; message: string }
> = {
  ADMIN_REQUIRED: {
    status: 403,
    message: "Administrator access is required.",
  },
  ORDER_NOT_FOUND: {
    status: 404,
    message: "Order not found.",
  },
  INVALID_ORDER_STATUS: {
    status: 400,
    message: "Invalid order status.",
  },
  INVALID_STATUS_TRANSITION: {
    status: 409,
    message: "This order cannot move to that status.",
  },
  ORDER_STATUS_IS_FINAL: {
    status: 409,
    message: "This order has already been completed or cancelled.",
  },
  INVENTORY_RESERVATION_MISMATCH: {
    status: 409,
    message:
      "Inventory reservation could not be reconciled. Please inspect inventory before retrying.",
  },
};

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
      { error: "Invalid order ID." },
      { status: 400 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = statusSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid order status." },
      { status: 400 }
    );
  }

  const { data, error } = await admin.supabase.rpc(
    "admin_update_order_status",
    {
      p_order_id: id,
      p_new_status: parsed.data.status,
    }
  );

  if (error) {
    console.error("Admin order status update failed:", {
      code: error.code,
      message: error.message,
    });

    const matchedError = Object.entries(databaseErrors).find(
      ([code]) => error.message.includes(code)
    );

    if (matchedError) {
      const [, response] = matchedError;

      return Response.json(
        { error: response.message },
        { status: response.status }
      );
    }

    return Response.json(
      { error: "Unable to update the order status." },
      { status: 500 }
    );
  }

  return Response.json({
    message: "Order status updated successfully.",
    result: data,
  });
}
