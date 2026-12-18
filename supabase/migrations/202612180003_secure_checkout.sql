
-- =========================================================
-- FAMILY SHOPPING CENTRE
-- PHASE 4: SECURE CHECKOUT AND INVENTORY RESERVATION
-- =========================================================

-- Store delivery address and checkout idempotency token.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_address TEXT;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS checkout_token UUID;

CREATE UNIQUE INDEX IF NOT EXISTS orders_checkout_token_unique
  ON public.orders(checkout_token)
  WHERE checkout_token IS NOT NULL;

-- Unique, sequential order-number source.
CREATE SEQUENCE IF NOT EXISTS public.family_shop_order_number_seq
  START WITH 1
  INCREMENT BY 1;

-- =========================================================
-- ATOMIC ORDER CREATION
-- =========================================================

CREATE OR REPLACE FUNCTION public.create_store_order(
  p_checkout_token UUID,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT,
  p_fulfillment_method TEXT,
  p_delivery_address TEXT,
  p_customer_note TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_item JSONB;
  v_variant_id UUID;
  v_quantity INTEGER;

  v_product RECORD;
  v_reserved_variant UUID;

  v_seen_variant_ids UUID[] := ARRAY[]::UUID[];
  v_order_items JSONB := '[]'::JSONB;

  v_order_id UUID;
  v_order_number TEXT;
  v_subtotal NUMERIC(12,2) := 0;
  v_line_total NUMERIC(12,2);

  v_existing_id UUID;
  v_existing_number TEXT;
  v_existing_status TEXT;
  v_existing_subtotal NUMERIC(12,2);
  v_existing_total NUMERIC(12,2);
BEGIN
  -- -------------------------------------------------------
  -- Validate checkout token and serialize duplicate submits.
  -- -------------------------------------------------------

  IF p_checkout_token IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_CHECKOUT_TOKEN';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_checkout_token::TEXT, 0)
  );

  -- Return the existing order when the same checkout is retried.
  SELECT
    o.id,
    o.order_number,
    o.status,
    o.subtotal,
    o.total_amount
  INTO
    v_existing_id,
    v_existing_number,
    v_existing_status,
    v_existing_subtotal,
    v_existing_total
  FROM public.orders AS o
  WHERE o.checkout_token = p_checkout_token;

  IF FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'orderId', v_existing_id,
      'orderNumber', v_existing_number,
      'status', v_existing_status,
      'subtotal', v_existing_subtotal,
      'totalAmount', v_existing_total,
      'alreadyCreated', TRUE
    );
  END IF;

  -- -------------------------------------------------------
  -- Validate customer information.
  -- -------------------------------------------------------

  IF p_customer_name IS NULL
    OR pg_catalog.char_length(pg_catalog.btrim(p_customer_name)) < 2
    OR pg_catalog.char_length(pg_catalog.btrim(p_customer_name)) > 100
  THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_CUSTOMER_NAME';
  END IF;

  IF p_customer_phone IS NULL
    OR pg_catalog.char_length(pg_catalog.btrim(p_customer_phone)) < 7
    OR pg_catalog.char_length(pg_catalog.btrim(p_customer_phone)) > 20
  THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_CUSTOMER_PHONE';
  END IF;

  IF p_customer_email IS NOT NULL
    AND pg_catalog.char_length(pg_catalog.btrim(p_customer_email)) > 254
  THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_CUSTOMER_EMAIL';
  END IF;

  IF p_fulfillment_method NOT IN (
    'store_visit',
    'home_delivery'
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_FULFILLMENT_METHOD';
  END IF;

  IF p_fulfillment_method = 'home_delivery'
    AND (
      p_delivery_address IS NULL
      OR pg_catalog.char_length(pg_catalog.btrim(p_delivery_address)) < 5
      OR pg_catalog.char_length(pg_catalog.btrim(p_delivery_address)) > 500
    )
  THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'DELIVERY_ADDRESS_REQUIRED';
  END IF;

  IF p_items IS NULL
    OR pg_catalog.jsonb_typeof(p_items) <> 'array'
    OR pg_catalog.jsonb_array_length(p_items) < 1
    OR pg_catalog.jsonb_array_length(p_items) > 50
  THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'INVALID_ORDER_ITEMS';
  END IF;

  -- -------------------------------------------------------
  -- Validate variants and reserve their inventory.
  -- Every reservation belongs to this same transaction.
  -- -------------------------------------------------------

  FOR v_item IN
    SELECT entry.value
    FROM pg_catalog.jsonb_array_elements(p_items) AS entry(value)
  LOOP

    IF pg_catalog.jsonb_typeof(v_item) <> 'object'
      OR pg_catalog.jsonb_typeof(v_item -> 'variantId') <> 'string'
      OR pg_catalog.jsonb_typeof(v_item -> 'quantity') <> 'number'
    THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'INVALID_ORDER_ITEM';
    END IF;

    IF (v_item ->> 'variantId') !~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'INVALID_VARIANT_ID';
    END IF;

    IF (v_item ->> 'quantity') !~ '^[0-9]+$' THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'INVALID_ITEM_QUANTITY';
    END IF;

    v_variant_id := (v_item ->> 'variantId')::UUID;
    v_quantity := (v_item ->> 'quantity')::INTEGER;

    IF v_quantity < 1 OR v_quantity > 50 THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'INVALID_ITEM_QUANTITY';
    END IF;

    IF pg_catalog.array_position(
      v_seen_variant_ids,
      v_variant_id
    ) IS NOT NULL THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'DUPLICATE_CART_VARIANT';
    END IF;

    v_seen_variant_ids := pg_catalog.array_append(
      v_seen_variant_ids,
      v_variant_id
    );

    -- Read the current product and variant from the database.
    SELECT
      pv.id AS variant_id,
      pv.sku AS variant_sku,
      pv.size,
      pv.color,
      p.id AS product_id,
      p.name AS product_name,
      p.sku AS product_sku,
      p.price
    INTO v_product
    FROM public.product_variants AS pv
    INNER JOIN public.products AS p
      ON p.id = pv.product_id
    WHERE
      pv.id = v_variant_id
      AND pv.is_active = TRUE
      AND p.status = 'active'
    FOR SHARE OF pv, p;

    IF NOT FOUND THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'VARIANT_UNAVAILABLE';
    END IF;

    -- Atomic conditional stock reservation.
    UPDATE public.inventory AS i
    SET
      reserved_quantity = i.reserved_quantity + v_quantity,
      updated_at = pg_catalog.now()
    WHERE
      i.variant_id = v_variant_id
      AND i.stock_quantity - i.reserved_quantity >= v_quantity
    RETURNING i.variant_id
    INTO v_reserved_variant;

    IF NOT FOUND THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'INSUFFICIENT_STOCK';
    END IF;

    -- Always use the current database price.
    v_line_total := v_product.price * v_quantity;
    v_subtotal := v_subtotal + v_line_total;

    -- Snapshot product and variant details for the order.
    v_order_items := v_order_items ||
      pg_catalog.jsonb_build_array(
        pg_catalog.jsonb_build_object(
          'product_id', v_product.product_id,
          'variant_id', v_product.variant_id,
          'product_name', v_product.product_name,
          'product_sku', COALESCE(
            v_product.variant_sku,
            v_product.product_sku
          ),
          'variant_label', NULLIF(
            pg_catalog.concat_ws(
              ' / ',
              NULLIF(v_product.size, ''),
              NULLIF(v_product.color, '')
            ),
            ''
          ),
          'unit_price', v_product.price,
          'quantity', v_quantity,
          'line_total', v_line_total
        )
      );

  END LOOP;

  -- -------------------------------------------------------
  -- Generate an order number.
  -- Kathmandu local date; sequence is safe under concurrency.
  -- -------------------------------------------------------

  v_order_number :=
    'FSC-' ||
    pg_catalog.to_char(
      pg_catalog.now() AT TIME ZONE 'Asia/Kathmandu',
      'YYYYMMDD'
    ) ||
    '-' ||
    pg_catalog.lpad(
      pg_catalog.nextval(
        'public.family_shop_order_number_seq'::REGCLASS
      )::TEXT,
      6,
      '0'
    );

  -- -------------------------------------------------------
  -- Insert the order.
  -- Pay at shop is the only enabled payment method for now.
  -- -------------------------------------------------------

  INSERT INTO public.orders (
    order_number,
    checkout_token,
    customer_user_id,
    customer_name,
    customer_phone,
    customer_email,
    status,
    fulfillment_method,
    delivery_address,
    payment_method,
    whatsapp_number,
    customer_note,
    currency,
    subtotal,
    discount,
    total_amount
  )
  VALUES (
    v_order_number,
    p_checkout_token,
    auth.uid(),
    pg_catalog.btrim(p_customer_name),
    pg_catalog.btrim(p_customer_phone),
    NULLIF(pg_catalog.btrim(p_customer_email), ''),
    'pending',
    p_fulfillment_method,
    CASE
      WHEN p_fulfillment_method = 'home_delivery'
      THEN pg_catalog.btrim(p_delivery_address)
      ELSE NULL
    END,
    'pay_at_shop',
    pg_catalog.btrim(p_customer_phone),
    NULLIF(pg_catalog.btrim(p_customer_note), ''),
    'NPR',
    v_subtotal,
    0,
    v_subtotal
  )
  RETURNING id INTO v_order_id;

  -- -------------------------------------------------------
  -- Insert order-item snapshots.
  -- -------------------------------------------------------

  INSERT INTO public.order_items (
    order_id,
    product_id,
    variant_id,
    product_name,
    product_sku,
    variant_label,
    unit_price,
    quantity,
    line_total
  )
  SELECT
    v_order_id,
    item.product_id,
    item.variant_id,
    item.product_name,
    item.product_sku,
    item.variant_label,
    item.unit_price,
    item.quantity,
    item.line_total
  FROM pg_catalog.jsonb_to_recordset(v_order_items) AS item(
    product_id UUID,
    variant_id UUID,
    product_name TEXT,
    product_sku TEXT,
    variant_label TEXT,
    unit_price NUMERIC,
    quantity INTEGER,
    line_total NUMERIC
  );

  -- Record the selected pay-at-shop method.
  INSERT INTO public.payments (
    order_id,
    provider,
    status,
    amount,
    currency
  )
  VALUES (
    v_order_id,
    'pay_at_shop',
    'pending',
    v_subtotal,
    'NPR'
  );

  -- -------------------------------------------------------
  -- Return a minimal confirmation response.
  -- -------------------------------------------------------

  RETURN pg_catalog.jsonb_build_object(
    'orderId', v_order_id,
    'orderNumber', v_order_number,
    'status', 'pending',
    'subtotal', v_subtotal,
    'totalAmount', v_subtotal,
    'alreadyCreated', FALSE
  );
END;
$function$;

-- Only public checkout roles may execute the function.
REVOKE ALL ON FUNCTION public.create_store_order(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_store_order(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB
) TO anon, authenticated;

-- Do not grant direct sequence access to public shoppers.
REVOKE ALL ON SEQUENCE public.family_shop_order_number_seq
FROM PUBLIC, anon, authenticated;
