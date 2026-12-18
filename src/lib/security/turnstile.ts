
import "server-only";

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const TEST_SUCCESS_SECRET =
  "1x0000000000000000000000000000000AA";

const TEST_FAILURE_SECRET =
  "2x0000000000000000000000000000000AA";

type TurnstileResponse = {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
};

export async function verifyTurnstileToken(token: string) {
  if (!token || token.length > 2048) {
    return false;
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    throw new Error("Turnstile server secret is not configured.");
  }

  const isTestSecret = [
    TEST_SUCCESS_SECRET,
    TEST_FAILURE_SECRET,
  ].includes(secret);

  if (process.env.NODE_ENV === "production" && isTestSecret) {
    throw new Error("Turnstile test keys cannot be used in production.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        secret,
        response: token,
      }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error("Turnstile verification service returned an error.");
    }

    const result =
      (await response.json()) as TurnstileResponse;

    if (!result.success) {
      return false;
    }

    // Official Cloudflare test secrets return example.com
    // and omit action. Do not apply production checks to test keys.
    if (isTestSecret) {
      return process.env.NODE_ENV !== "production";
    }

    const allowedHostnames = (
      process.env.TURNSTILE_ALLOWED_HOSTNAMES ?? ""
    )
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean);

    if (!allowedHostnames.length) {
      throw new Error("Production Turnstile hostnames are not configured.");
    }

    if (
      !result.hostname ||
      !allowedHostnames.includes(result.hostname.toLowerCase())
    ) {
      return false;
    }

    if (result.action !== "checkout") {
      return false;
    }

    return true;
  } finally {
    clearTimeout(timeout);
  }
}
