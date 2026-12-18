-- Public product availability.
-- Does not grant shoppers direct access to the inventory table.

CREATE OR REPLACE FUNCTION public.get_public_product_variants(
  p_product_id UUID
)
RETURNS TABLE (
  variant_id UUID,
  size TEXT,
  color TEXT,
  available_quantity INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    pv.id AS variant_id,
    pv.size,
    pv.color,
    GREATEST(
      COALESCE(i.stock_quantity, 0) -
      COALESCE(i.reserved_quantity, 0),
      0
    )::INTEGER AS available_quantity
  FROM public.product_variants AS pv
  INNER JOIN public.products AS p
    ON p.id = pv.product_id
  LEFT JOIN public.inventory AS i
    ON i.variant_id = pv.id
  WHERE
    pv.product_id = p_product_id
    AND pv.is_active = TRUE
    AND p.status = 'active'
  ORDER BY
    pv.sort_order ASC,
    pv.created_at ASC;
$function$;

-- Restrict execution to the public catalogue roles.
REVOKE ALL ON FUNCTION public.get_public_product_variants(UUID)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_public_product_variants(UUID)
TO anon, authenticated;
