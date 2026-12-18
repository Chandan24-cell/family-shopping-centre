
-- =========================================================
-- FAMILY SHOPPING CENTRE
-- PHASE 4: PRIVATE CHECKOUT RATE LIMITING
-- =========================================================

CREATE TABLE IF NOT EXISTS public.checkout_rate_limits (
  identifier_hash TEXT PRIMARY KEY
    CHECK (identifier_hash ~ '^[0-9a-f]{64}$'),

  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0
    CHECK (request_count >= 0),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS checkout_rate_limits_updated_at_idx
ON public.checkout_rate_limits(updated_at);

ALTER TABLE public.checkout_rate_limits
ENABLE ROW LEVEL SECURITY;

-- No direct access for shoppers or normal authenticated users.
REVOKE ALL ON TABLE public.checkout_rate_limits
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.checkout_rate_limits
TO service_role;

-- =========================================================
-- ATOMIC RATE LIMIT FUNCTION
-- IP: 10 requests / 15 minutes
-- Phone: 5 requests / 1 hour
-- =========================================================

CREATE OR REPLACE FUNCTION public.consume_checkout_rate_limit(
  p_ip_hash TEXT,
  p_phone_hash TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.clock_timestamp();
  v_rule RECORD;
  v_count INTEGER;
  v_window_started TIMESTAMPTZ;
  v_retry_seconds INTEGER;
BEGIN

  IF p_ip_hash !~ '^[0-9a-f]{64}$'
    OR p_phone_hash !~ '^[0-9a-f]{64}$'
  THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_RATE_LIMIT_IDENTIFIER';
  END IF;

  -- Keep rate-limit storage bounded to recent activity.
  DELETE FROM public.checkout_rate_limits
  WHERE updated_at < v_now - INTERVAL '7 days';

  -- Acquire locks in a consistent order to prevent deadlocks.
  FOR v_rule IN
    SELECT *
    FROM (
      VALUES
        (pg_catalog.lower(p_ip_hash), 'ip', 10, 900),
        (pg_catalog.lower(p_phone_hash), 'phone', 5, 3600)
    ) AS limits(identifier_hash, scope, max_requests, window_seconds)
    ORDER BY identifier_hash
  LOOP

    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_rule.identifier_hash, 0)
    );

    INSERT INTO public.checkout_rate_limits (
      identifier_hash,
      window_started_at,
      request_count,
      updated_at
    )
    VALUES (
      v_rule.identifier_hash,
      v_now,
      1,
      v_now
    )
    ON CONFLICT (identifier_hash)
    DO UPDATE SET

      window_started_at = CASE
        WHEN public.checkout_rate_limits.window_started_at
          <= v_now - pg_catalog.make_interval(
            secs => v_rule.window_seconds
          )
        THEN v_now
        ELSE public.checkout_rate_limits.window_started_at
      END,

      request_count = CASE
        WHEN public.checkout_rate_limits.window_started_at
          <= v_now - pg_catalog.make_interval(
            secs => v_rule.window_seconds
          )
        THEN 1
        ELSE LEAST(
          public.checkout_rate_limits.request_count + 1,
          v_rule.max_requests + 1
        )
      END,

      updated_at = v_now

    RETURNING
      request_count,
      window_started_at
    INTO
      v_count,
      v_window_started;

    IF v_count > v_rule.max_requests THEN

      v_retry_seconds := GREATEST(
        1,
        CEIL(
          EXTRACT(
            EPOCH FROM (
              v_window_started
              + pg_catalog.make_interval(
                  secs => v_rule.window_seconds
                )
              - v_now
            )
          )
        )::INTEGER
      );

      RETURN pg_catalog.jsonb_build_object(
        'allowed', FALSE,
        'retryAfterSeconds', v_retry_seconds
      );

    END IF;

  END LOOP;

  RETURN pg_catalog.jsonb_build_object(
    'allowed', TRUE,
    'retryAfterSeconds', 0
  );

END;
$function$;

-- Only the server-side service client may execute this function.
REVOKE ALL ON FUNCTION public.consume_checkout_rate_limit(
  TEXT, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_checkout_rate_limit(
  TEXT, TEXT
) TO service_role;
