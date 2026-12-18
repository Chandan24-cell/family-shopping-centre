
import { z } from "zod";

import { createServiceClient } from "@/lib/supabase/service";
import { checkCheckoutRateLimit } from "@/lib/security/checkout-rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

const checkoutSchema = z.object({
  checkoutToken: z.string().uuid(),
  turnstileToken: z.string().min(1).max(2048),

  customer: z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(7).max(20),
    email: z.union([
      z.string().trim().email().max(254),
      z.literal(""),
    ]).optional(),
  }),

  fulfillmentMethod: z.enum([
    "store_visit",
    "home_delivery",
  ]),

  deliveryAddress: z.string().trim().max(500).optional(),
  customerNote: z.string().trim().max(500).optional(),

  items: z.array(
    z.object({
      variantId: z.string().uuid(),
      quantity: z.number().int().min(1).max(50),
    })
  ).min(1).max(50),
}).strict();

const databaseErrors: Record<
  string,
  { status: number; message: string }
> = {
  INVALID_CHECKOUT_TOKEN: {
    status: 400,
    message: "Invalid checkout session. Please try again.",
  },
  INVALID_CUSTOMER_NAME: {
    status: 400,
    message: "Please enter a valid customer name.",
  },
  INVALID_CUSTOMER_PHONE: {
    status: 400,
    message: "Please enter a valid phone number.",
  },
  INVALID_CUSTOMER_EMAIL: {
    status: 400,
    message: "Please enter a valid email address.",
  },
  INVALID_FULFILLMENT_METHOD: {
    status: 400,
    message: "Please select a valid fulfilment method.",
  },
  DELIVERY_ADDRESS_REQUIRED: {
    status: 400,
    message: "Please provide your delivery address.",
  },
  INVALID_ORDER_ITEMS: {
    status: 400,
    message: "Your shopping bag is empty or invalid.",
  },
  INVALID_ORDER_ITEM: {
    status: 400,
    message: "One or more shopping bag items are invalid.",
  },
  INVALID_VARIANT_ID: {
    status: 400,
    message: "A selected product variant is invalid.",
  },
  INVALID_ITEM_QUANTITY: {
    status: 400,
    message: "Please check the product quantities.",
  },
  DUPLICATE_CART_VARIANT: {
    status: 400,
    message: "Your shopping bag contains a duplicate variant.",
  },
  VARIANT_UNAVAILABLE: {
    status: 409,
    message: "A selected product variant is no longer available.",
  },
  INSUFFICIENT_STOCK: {
    status: 409,
    message: "There is insufficient stock for one or more items.",
  },
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Please check your checkout details and shopping bag.",
        issues: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  if (
    input.fulfillmentMethod === "home_delivery" &&
    (!input.deliveryAddress || input.deliveryAddress.length < 5)
  ) {
    return Response.json(
      { error: "Please provide your complete delivery address." },
      { status: 400 }
    );
  }

  const variantIds = input.items.map((item) => item.variantId);

  if (new Set(variantIds).size !== variantIds.length) {
    return Response.json(
      { error: "Your shopping bag contains a duplicate variant." },
      { status: 400 }
    );
  }

  // 1. Verify CAPTCHA first.
  let captchaVerified = false;

  try {
    captchaVerified = await verifyTurnstileToken(
      input.turnstileToken
    );
  } catch (error) {
    console.error("Turnstile verification unavailable:", error);

    return Response.json(
      {
        error: "Security verification is temporarily unavailable.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  if (!captchaVerified) {
    return Response.json(
      {
        error: "Security verification failed. Please try again.",
      },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  // 2. Apply persistent IP and phone rate limiting.
  let rateLimit;

  try {
    rateLimit = await checkCheckoutRateLimit(
      request,
      input.customer.phone
    );
  } catch (error) {
    console.error("Checkout protection unavailable:", error);

    return Response.json(
      {
        error:
          "Checkout is temporarily unavailable. Please try again later.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  if (!rateLimit.allowed) {
    const retryAfter = Math.max(
      1,
      Math.ceil(rateLimit.retryAfterSeconds)
    );

    return Response.json(
      {
        error:
          "Too many checkout attempts. Please try again later.",
        retryAfterSeconds: retryAfter,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  try {
    const supabase = createServiceClient();

    const { data, error } = await supabase.rpc(
      "create_store_order",
      {
        p_checkout_token: input.checkoutToken,
        p_customer_name: input.customer.name,
        p_customer_phone: input.customer.phone,
        p_customer_email: input.customer.email || null,
        p_fulfillment_method: input.fulfillmentMethod,
        p_delivery_address: input.deliveryAddress || null,
        p_customer_note: input.customerNote || null,
        p_items: input.items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      }
    );

    if (error) {
      console.error("Order creation failed:", {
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
        { error: "We could not complete your order. Please try again." },
        { status: 500 }
      );
    }

    const order = data as {
      orderId: string;
      orderNumber: string;
      status: string;
      subtotal: number | string;
      totalAmount: number | string;
      alreadyCreated: boolean;
    } | null;

    if (
      !order ||
      !order.orderId ||
      !order.orderNumber
    ) {
      console.error("Order function returned an unexpected response.");

      return Response.json(
        {
          error:
            "We could not confirm your order. Please contact the store.",
        },
        { status: 502 }
      );
    }

    return Response.json(
      {
        success: true,
        order: {
          id: order.orderId,
          orderNumber: order.orderNumber,
          status: order.status,
          subtotal: Number(order.subtotal),
          totalAmount: Number(order.totalAmount),
        },
        alreadyCreated: order.alreadyCreated,
      },
      {
        status: order.alreadyCreated ? 200 : 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Order API error:", error);

    return Response.json(
      {
        error: "The order service is temporarily unavailable.",
      },
      { status: 503 }
    );
  }
}
