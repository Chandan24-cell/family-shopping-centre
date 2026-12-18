
-- =========================================================
-- FAMILY SHOPPING CENTRE
-- PHASE 4: ORDER STATUS AND INVENTORY LIFECYCLE
-- =========================================================

CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id UUID,
  p_new_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_current_status TEXT;
  v_item RECORD;
BEGIN

  -- Verify administrator permissions.
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'ADMIN_REQUIRED';
  END IF;

  IF p_order_id IS NULL OR p_new_status IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_ORDER_STATUS';
  END IF;

  -- Lock the order to prevent concurrent status changes.
  SELECT status
  INTO v_current_status
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'ORDER_NOT_FOUND';
  END IF;

  -- Supported status transitions.
  IF p_new_status NOT IN (
    'confirmed',
    'preparing',
    'ready_for_pickup',
    'completed',
    'cancelled'
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_ORDER_STATUS';
  END IF;

  -- Repeated requests must not deduct or release stock again.
  IF v_current_status = p_new_status THEN
    RETURN pg_catalog.jsonb_build_object(
      'success', TRUE,
      'orderId', p_order_id,
      'status', v_current_status,
      'alreadyUpdated', TRUE
    );
  END IF;

  -- Completed and cancelled orders are terminal.
  IF v_current_status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'ORDER_STATUS_IS_FINAL';
  END IF;

  -- Validate the transition.
  IF NOT (
    (v_current_status = 'pending'
      AND p_new_status IN ('confirmed', 'cancelled'))
    OR
    (v_current_status = 'confirmed'
      AND p_new_status IN ('preparing', 'cancelled'))
    OR
    (v_current_status = 'preparing'
      AND p_new_status IN (
        'ready_for_pickup',
        'completed',
        'cancelled'
      ))
    OR
    (v_current_status = 'ready_for_pickup'
      AND p_new_status IN ('completed', 'cancelled'))
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_STATUS_TRANSITION';
  END IF;

  -- -------------------------------------------------------
  -- CANCEL ORDER: release reserved inventory.
  -- -------------------------------------------------------

  IF p_new_status = 'cancelled' THEN

    FOR v_item IN
      SELECT
        oi.variant_id,
        SUM(oi.quantity)::INTEGER AS quantity
      FROM public.order_items AS oi
      WHERE
        oi.order_id = p_order_id
        AND oi.variant_id IS NOT NULL
      GROUP BY oi.variant_id
      ORDER BY oi.variant_id
    LOOP

      UPDATE public.inventory
      SET
        reserved_quantity = reserved_quantity - v_item.quantity,
        updated_at = pg_catalog.now()
      WHERE
        variant_id = v_item.variant_id
        AND reserved_quantity >= v_item.quantity;

      IF NOT FOUND THEN
        RAISE EXCEPTION USING
          ERRCODE = 'P0001',
          MESSAGE = 'INVENTORY_RESERVATION_MISMATCH';
      END IF;

    END LOOP;

  END IF;

  -- -------------------------------------------------------
  -- COMPLETE ORDER: deduct sold stock and release reservation.
  -- -------------------------------------------------------

  IF p_new_status = 'completed' THEN

    FOR v_item IN
      SELECT
        oi.variant_id,
        SUM(oi.quantity)::INTEGER AS quantity
      FROM public.order_items AS oi
      WHERE
        oi.order_id = p_order_id
        AND oi.variant_id IS NOT NULL
      GROUP BY oi.variant_id
      ORDER BY oi.variant_id
    LOOP

      UPDATE public.inventory
      SET
        stock_quantity = stock_quantity - v_item.quantity,
        reserved_quantity = reserved_quantity - v_item.quantity,
        updated_at = pg_catalog.now()
      WHERE
        variant_id = v_item.variant_id
        AND stock_quantity >= v_item.quantity
        AND reserved_quantity >= v_item.quantity;

      IF NOT FOUND THEN
        RAISE EXCEPTION USING
          ERRCODE = 'P0001',
          MESSAGE = 'INVENTORY_RESERVATION_MISMATCH';
      END IF;

    END LOOP;

  END IF;

  -- Update order status only after inventory operations succeed.
  UPDATE public.orders
  SET
    status = p_new_status,
    updated_at = pg_catalog.now()
  WHERE id = p_order_id;

  RETURN pg_catalog.jsonb_build_object(
    'success', TRUE,
    'orderId', p_order_id,
    'previousStatus', v_current_status,
    'status', p_new_status,
    'alreadyUpdated', FALSE
  );

END;
$function$;

-- Only authenticated administrators may use this function.
REVOKE ALL ON FUNCTION public.admin_update_order_status(UUID, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_update_order_status(UUID, TEXT)
TO authenticated;
