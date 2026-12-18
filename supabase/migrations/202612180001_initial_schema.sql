
-- =========================================================
-- FAMILY SHOPPING CENTRE
-- Initial PostgreSQL database schema
-- Currency: NPR
-- =========================================================

-- 1. ADMIN AND CUSTOMER PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PRODUCTS
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL
    REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  sku TEXT UNIQUE,
  price NUMERIC(12,2) NOT NULL CHECK (price > 0),
  compare_at_price NUMERIC(12,2),
  currency TEXT NOT NULL DEFAULT 'NPR',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'archived')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  badge TEXT CHECK (
    badge IS NULL OR
    badge IN ('NEW ARRIVAL', 'BESTSELLER', 'LIMITED')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_discount_price CHECK (
    compare_at_price IS NULL OR compare_at_price > price
  )
);

-- 4. PRODUCT IMAGES
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL
    REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS
  product_images_one_primary_per_product
ON public.product_images(product_id)
WHERE is_primary = TRUE;

-- 5. PRODUCT VARIANTS
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL
    REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE,
  size TEXT,
  color TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. INVENTORY
CREATE TABLE IF NOT EXISTS public.inventory (
  variant_id UUID PRIMARY KEY
    REFERENCES public.product_variants(id) ON DELETE CASCADE,
  stock_quantity INTEGER NOT NULL DEFAULT 0
    CHECK (stock_quantity >= 0),
  reserved_quantity INTEGER NOT NULL DEFAULT 0
    CHECK (
      reserved_quantity >= 0
      AND reserved_quantity <= stock_quantity
    ),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ORDERS
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,

  customer_user_id UUID REFERENCES auth.users(id)
    ON DELETE SET NULL,

  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,

  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'pending',
      'awaiting_payment',
      'payment_verification',
      'confirmed',
      'preparing',
      'ready_for_pickup',
      'completed',
      'cancelled'
    )),

  fulfillment_method TEXT NOT NULL DEFAULT 'store_visit'
    CHECK (fulfillment_method IN (
      'store_visit',
      'home_delivery'
    )),

  payment_method TEXT NOT NULL
    CHECK (payment_method IN (
      'esewa',
      'bank_transfer',
      'pay_at_shop'
    )),

  whatsapp_number TEXT,
  customer_note TEXT,

  currency TEXT NOT NULL DEFAULT 'NPR',
  subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
  discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ORDER ITEMS
-- Product information is stored as a snapshot so historical
-- orders remain readable even if a product is changed later.

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  order_id UUID NOT NULL
    REFERENCES public.orders(id) ON DELETE CASCADE,

  product_id UUID
    REFERENCES public.products(id) ON DELETE SET NULL,

  variant_id UUID
    REFERENCES public.product_variants(id) ON DELETE SET NULL,

  product_name TEXT NOT NULL,
  product_sku TEXT,
  variant_label TEXT,

  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. PAYMENTS
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  order_id UUID NOT NULL
    REFERENCES public.orders(id) ON DELETE CASCADE,

  provider TEXT NOT NULL
    CHECK (provider IN (
      'esewa',
      'bank_transfer',
      'pay_at_shop'
    )),

  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'pending',
      'verification_pending',
      'paid',
      'failed',
      'refunded'
    )),

  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'NPR',

  provider_transaction_id TEXT UNIQUE,
  bank_reference TEXT,
  proof_storage_path TEXT,

  verified_by UUID REFERENCES public.profiles(id),
  paid_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. PUBLIC STORE SETTINGS
-- Never place eSewa secret keys or other API secrets here.
-- Bank details are public only because customers need them
-- to make voluntary bank transfers.

CREATE TABLE IF NOT EXISTS public.store_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),

  store_name TEXT NOT NULL,
  tagline TEXT,

  whatsapp_primary TEXT NOT NULL,
  whatsapp_secondary TEXT,

  town TEXT,
  address TEXT,
  district TEXT,
  province TEXT,
  country TEXT DEFAULT 'Nepal',
  postal_code TEXT,
  postal_areas TEXT[] DEFAULT ARRAY[]::TEXT[],

  bank_name TEXT,
  bank_account_name TEXT,
  bank_account_number TEXT,
  bank_branch TEXT,

  esewa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  bank_transfer_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  pay_at_shop_enabled BOOLEAN NOT NULL DEFAULT TRUE,

  is_public BOOLEAN NOT NULL DEFAULT TRUE,

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_products_category
  ON public.products(category_id);

CREATE INDEX IF NOT EXISTS idx_products_status
  ON public.products(status);

CREATE INDEX IF NOT EXISTS idx_products_featured
  ON public.products(is_featured);

CREATE INDEX IF NOT EXISTS idx_product_images_product
  ON public.product_images(product_id);

CREATE INDEX IF NOT EXISTS idx_variants_product
  ON public.product_variants(product_id);

CREATE INDEX IF NOT EXISTS idx_orders_created
  ON public.orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_status
  ON public.orders(status);

CREATE INDEX IF NOT EXISTS idx_order_items_order
  ON public.order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_payments_order
  ON public.payments(order_id);

-- =========================================================
-- ADMIN AUTHORIZATION FUNCTION
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
      AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- =========================================================
-- AUTH PROFILE CREATION
-- New Supabase users start with the customer role.
-- Admin privileges are assigned separately by the owner.
-- =========================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name'
    ),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = 'pg_catalog'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS categories_updated_at ON public.categories;
CREATE TRIGGER categories_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS products_updated_at ON public.products;
CREATE TRIGGER products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS inventory_updated_at ON public.inventory;
CREATE TRIGGER inventory_updated_at
BEFORE UPDATE ON public.inventory
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS payments_updated_at ON public.payments;
CREATE TRIGGER payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS store_settings_updated_at ON public.store_settings;
CREATE TRIGGER store_settings_updated_at
BEFORE UPDATE ON public.store_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================
-- ENABLE ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- TABLE GRANTS
-- Explicit privileges, followed by RLS policies.
-- =========================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

REVOKE ALL ON TABLE
  public.profiles,
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.inventory,
  public.orders,
  public.order_items,
  public.payments,
  public.store_settings
FROM anon, authenticated;

-- Public catalogue access
GRANT SELECT ON
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.store_settings
TO anon, authenticated;

-- Administrator management
GRANT INSERT, UPDATE, DELETE ON
  public.categories,
  public.products,
  public.product_images,
  public.product_variants
TO authenticated;

GRANT SELECT, UPDATE ON
  public.profiles,
  public.inventory,
  public.orders,
  public.payments
TO authenticated;

GRANT SELECT ON public.order_items TO authenticated;
GRANT UPDATE ON public.store_settings TO authenticated;

-- Trusted backend access
GRANT ALL PRIVILEGES ON
  public.profiles,
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.inventory,
  public.orders,
  public.order_items,
  public.payments,
  public.store_settings
TO service_role;

-- =========================================================
-- PROFILES POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Admins read all profiles" ON public.profiles;
CREATE POLICY "Admins read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update profiles" ON public.profiles;
CREATE POLICY "Admins update profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- =========================================================
-- CATEGORIES POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
ON public.categories FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admins read all categories" ON public.categories;
CREATE POLICY "Admins read all categories"
ON public.categories FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins insert categories" ON public.categories;
CREATE POLICY "Admins insert categories"
ON public.categories FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update categories" ON public.categories;
CREATE POLICY "Admins update categories"
ON public.categories FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins delete categories" ON public.categories;
CREATE POLICY "Admins delete categories"
ON public.categories FOR DELETE
TO authenticated
USING ((SELECT public.is_admin()));

-- =========================================================
-- PRODUCTS POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products"
ON public.products FOR SELECT
TO anon, authenticated
USING (status = 'active');

DROP POLICY IF EXISTS "Admins read all products" ON public.products;
CREATE POLICY "Admins read all products"
ON public.products FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins insert products" ON public.products;
CREATE POLICY "Admins insert products"
ON public.products FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update products" ON public.products;
CREATE POLICY "Admins update products"
ON public.products FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins delete products" ON public.products;
CREATE POLICY "Admins delete products"
ON public.products FOR DELETE
TO authenticated
USING ((SELECT public.is_admin()));

-- =========================================================
-- PRODUCT IMAGES POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Public read active product images" ON public.product_images;
CREATE POLICY "Public read active product images"
ON public.product_images FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.id = product_id
      AND p.status = 'active'
  )
);

DROP POLICY IF EXISTS "Admins read all product images" ON public.product_images;
CREATE POLICY "Admins read all product images"
ON public.product_images FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins insert product images" ON public.product_images;
CREATE POLICY "Admins insert product images"
ON public.product_images FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update product images" ON public.product_images;
CREATE POLICY "Admins update product images"
ON public.product_images FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins delete product images" ON public.product_images;
CREATE POLICY "Admins delete product images"
ON public.product_images FOR DELETE
TO authenticated
USING ((SELECT public.is_admin()));

-- =========================================================
-- PRODUCT VARIANTS POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Public read active variants" ON public.product_variants;
CREATE POLICY "Public read active variants"
ON public.product_variants FOR SELECT
TO anon, authenticated
USING (
  is_active = TRUE
  AND EXISTS (
    SELECT 1 FROM public.products p
    WHERE p.id = product_id
      AND p.status = 'active'
  )
);

DROP POLICY IF EXISTS "Admins read all variants" ON public.product_variants;
CREATE POLICY "Admins read all variants"
ON public.product_variants FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins insert variants" ON public.product_variants;
CREATE POLICY "Admins insert variants"
ON public.product_variants FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update variants" ON public.product_variants;
CREATE POLICY "Admins update variants"
ON public.product_variants FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins delete variants" ON public.product_variants;
CREATE POLICY "Admins delete variants"
ON public.product_variants FOR DELETE
TO authenticated
USING ((SELECT public.is_admin()));

-- =========================================================
-- INVENTORY POLICIES
-- Exact stock quantities are admin-only.
-- =========================================================

DROP POLICY IF EXISTS "Admins read inventory" ON public.inventory;
CREATE POLICY "Admins read inventory"
ON public.inventory FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins insert inventory" ON public.inventory;
CREATE POLICY "Admins insert inventory"
ON public.inventory FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update inventory" ON public.inventory;
CREATE POLICY "Admins update inventory"
ON public.inventory FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins delete inventory" ON public.inventory;
CREATE POLICY "Admins delete inventory"
ON public.inventory FOR DELETE
TO authenticated
USING ((SELECT public.is_admin()));

-- =========================================================
-- ORDERS POLICIES
-- Guest checkout writes will use a validated server API.
-- Customers cannot read other customers' orders.
-- =========================================================

DROP POLICY IF EXISTS "Admins read orders" ON public.orders;
CREATE POLICY "Admins read orders"
ON public.orders FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update orders" ON public.orders;
CREATE POLICY "Admins update orders"
ON public.orders FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- =========================================================
-- ORDER ITEMS POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Admins read order items" ON public.order_items;
CREATE POLICY "Admins read order items"
ON public.order_items FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

-- =========================================================
-- PAYMENTS POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Admins read payments" ON public.payments;
CREATE POLICY "Admins read payments"
ON public.payments FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update payments" ON public.payments;
CREATE POLICY "Admins update payments"
ON public.payments FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- =========================================================
-- STORE SETTINGS POLICIES
-- Public settings include WhatsApp and displayed bank details.
-- No gateway secrets should be stored in this table.
-- =========================================================

DROP POLICY IF EXISTS "Public read store settings" ON public.store_settings;
CREATE POLICY "Public read store settings"
ON public.store_settings FOR SELECT
TO anon, authenticated
USING (is_public = TRUE);

DROP POLICY IF EXISTS "Admins read store settings" ON public.store_settings;
CREATE POLICY "Admins read store settings"
ON public.store_settings FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins update store settings" ON public.store_settings;
CREATE POLICY "Admins update store settings"
ON public.store_settings FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- =========================================================
-- INITIAL CATEGORIES
-- Existing website slugs are preserved.
-- =========================================================

INSERT INTO public.categories (
  slug, name, description, sort_order
)
VALUES
  ('mens-fashion', 'Men''s Clothing',
   'Everyday essentials and considered style.', 1),

  ('womens-fashion', 'Women''s Clothing',
   'Discover pieces for every moment and mood.', 2),

  ('accessories', 'Belts & Accessories',
   'The finishing touches that complete your look.', 3),

  ('ladies-items', 'Ladies'' Items',
   'Beautiful accessories and everyday favourites.', 4),

  ('kids', 'Kids'' Clothing',
   'Comfortable favourites for little ones.', 5),

  ('watches', 'Watches & Sunglasses',
   'Timeless details for every day.', 6),

  ('fancy-items', 'Other Fancy Items',
   'Explore something special.', 7)

ON CONFLICT (slug) DO NOTHING;

-- =========================================================
-- INITIAL BUSINESS SETTINGS
-- Bank details and eSewa activation are left unconfigured.
-- =========================================================

INSERT INTO public.store_settings (
  id,
  store_name,
  tagline,
  whatsapp_primary,
  whatsapp_secondary,
  town,
  address,
  district,
  province,
  country,
  postal_code,
  postal_areas,
  esewa_enabled,
  bank_transfer_enabled,
  pay_at_shop_enabled
)
VALUES (
  1,
  'Family Shopping Centre',
  'Your Style. Your Choice. Your Family Store.',
  '9779708145292',
  '9779804265316',
  'Jeetpur Simara Sub-Metropolitan City',
  'Family Shopping Centre, Ward No. 15, Jeetpur Simara Sub-Metropolitan City, Bara, Madhesh Province, Nepal - 2070315',
  'Bara',
  'Madhesh Province',
  'Nepal',
  '2070315',
  ARRAY['2070315'],
  FALSE,
  FALSE,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- STORAGE BUCKETS
-- =========================================================

INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
VALUES
  (
    'product-images',
    'product-images',
    TRUE,
    8388608,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'payment-proofs',
    'payment-proofs',
    FALSE,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- =========================================================
-- STORAGE ACCESS POLICIES
-- =========================================================

DROP POLICY IF EXISTS "Public view product images" ON storage.objects;
CREATE POLICY "Public view product images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
CREATE POLICY "Admins upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admins update product images storage" ON storage.objects;
CREATE POLICY "Admins update product images storage"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (SELECT public.is_admin())
)
WITH CHECK (
  bucket_id = 'product-images'
  AND (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admins delete product images storage" ON storage.objects;
CREATE POLICY "Admins delete product images storage"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admins view payment proofs" ON storage.objects;
CREATE POLICY "Admins view payment proofs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admins upload payment proofs" ON storage.objects;
CREATE POLICY "Admins upload payment proofs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'payment-proofs'
  AND (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admins delete payment proofs" ON storage.objects;
CREATE POLICY "Admins delete payment proofs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND (SELECT public.is_admin())
);

-- =========================================================
-- END OF INITIAL MIGRATION
-- =========================================================
