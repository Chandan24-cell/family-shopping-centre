
import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";

import { createServiceClient } from "@/lib/supabase/service";

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function hashIdentifier(value: string, secret: string) {
  return createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

function getClientIp(request: Request) {
  // Local development: all local requests share one test bucket.
  if (process.env.NODE_ENV !== "production") {
    return "local-development";
  }

  // Netlify supplies the connecting client's IP in this header.
  if (process.env.CLIENT_IP_PROVIDER === "netlify") {
    const candidate = request.headers
      .get("x-nf-client-connection-ip")
      ?.trim();

    if (candidate && isIP(candidate)) {
      return candidate;
    }
  }

  // Preserve Vercel support for deployments using Vercel.
  if (process.env.CLIENT_IP_PROVIDER === "vercel") {
    const candidate = request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim();

    if (candidate && isIP(candidate)) {
      return candidate;
    }
  }

  // Fail closed until the actual production proxy is configured.
  throw new Error(
    "Trusted production client IP configuration is missing."
  );
}

export async function checkCheckoutRateLimit(
  request: Request,
  phone: string
): Promise<RateLimitResult> {
  const secret = process.env.RATE_LIMIT_HMAC_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error("Rate-limit HMAC configuration is unavailable.");
  }

  const normalizedPhone = phone.replace(/\D/g, "");

  if (
    normalizedPhone.length < 7 ||
    normalizedPhone.length > 20
  ) {
    throw new Error("Invalid customer phone number.");
  }

  const ip = getClientIp(request);

  const ipHash = hashIdentifier(`ip:${ip}`, secret);
  const phoneHash = hashIdentifier(
    `phone:${normalizedPhone}`,
    secret
  );

  const supabase = createServiceClient();

  const { data, error } = await supabase.rpc(
    "consume_checkout_rate_limit",
    {
      p_ip_hash: ipHash,
      p_phone_hash: phoneHash,
    }
  );

  if (error) {
    console.error("Checkout rate-limit service failed:", {
      code: error.code,
    });

    // Fail closed: do not process checkout without rate limiting.
    throw new Error("Checkout protection is temporarily unavailable.");
  }

  const result = data as RateLimitResult | null;

  if (
    !result ||
    typeof result.allowed !== "boolean" ||
    typeof result.retryAfterSeconds !== "number"
  ) {
    throw new Error("Invalid rate-limit service response.");
  }

  return result;
}
