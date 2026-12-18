
-- =========================================================
-- FAMILY SHOPPING CENTRE
-- Restrict order creation to the trusted server.
-- =========================================================

REVOKE ALL ON FUNCTION public.create_store_order(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_store_order(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB
)
TO service_role;
