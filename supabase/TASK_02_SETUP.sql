-- ============================================================================
-- ELMEZYANY BIO | المزياني بيو — TASK 02: Supabase Schema, RLS, Storage & Seed
-- Target Project: https://yfxskebpzylfmbhrrdtf.supabase.co
-- Idempotent script: safe to re-run without duplicates or deleting data.
-- Execute in Supabase Dashboard -> SQL Editor as project owner.
-- ============================================================================

BEGIN;

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Timestamp Maintenance Helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 3. Admin Users Table (Locked against all client writes)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Security Definer Admin Verification Helper
-- Never trusts generic authenticated role; checks explicit active entry in admin_users.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
      AND au.role IN ('admin', 'super_admin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- 5. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (char_length(trim(slug)) > 0),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  description text,
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Products Table (Aligned 1:1 with storefront & admin catalog)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (char_length(trim(slug)) > 0),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  order_value text NOT NULL CHECK (char_length(trim(order_value)) > 0),
  category_slug text NOT NULL REFERENCES public.categories(slug) ON UPDATE CASCADE ON DELETE RESTRICT,
  description text NOT NULL DEFAULT '',
  image_path text NOT NULL DEFAULT '/assets/images/product-honey.webp',
  image_alt text,
  price_mad numeric(10, 2) CHECK (price_mad IS NULL OR price_mad >= 0),
  previous_price_mad numeric(10, 2) CHECK (previous_price_mad IS NULL OR previous_price_mad >= 0),
  weight_label text,
  packaging_ref text,
  ingredients text,
  availability_status text,
  featured_in_all boolean NOT NULL DEFAULT false,
  is_sensitive_interest boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  is_visible boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Packs & Relational Pack Items Tables
CREATE TABLE IF NOT EXISTS public.packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (char_length(trim(slug)) > 0),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  note text NOT NULL DEFAULT 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن',
  price_mad numeric(10, 2) CHECK (price_mad IS NULL OR price_mad >= 0),
  is_available boolean NOT NULL DEFAULT true,
  is_visible boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pack_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id uuid NOT NULL REFERENCES public.packs(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_pack_items_pack_product UNIQUE (pack_id, product_id)
);

-- 8. Store Settings Table (Single-row enforced configuration)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name_ar text NOT NULL,
  store_name_en text NOT NULL,
  whatsapp_number text NOT NULL CHECK (char_length(trim(whatsapp_number)) >= 9),
  display_phone text NOT NULL CHECK (char_length(trim(display_phone)) >= 9),
  working_hours text,
  city text,
  canonical_url text,
  instagram_url text,
  facebook_url text,
  tiktok_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_categories_visible_order
  ON public.categories (is_visible, sort_order);

CREATE INDEX IF NOT EXISTS idx_products_category_slug
  ON public.products (category_slug);

CREATE INDEX IF NOT EXISTS idx_products_visible_avail_order
  ON public.products (is_visible, is_available, display_order);

CREATE INDEX IF NOT EXISTS idx_products_featured
  ON public.products (featured_in_all, is_visible, display_order);

CREATE INDEX IF NOT EXISTS idx_packs_visible_order
  ON public.packs (is_visible, display_order);

CREATE INDEX IF NOT EXISTS idx_pack_items_pack_order
  ON public.pack_items (pack_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_pack_items_product_id
  ON public.pack_items (product_id);

-- 10. Updated-at Triggers
DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_packs_updated_at ON public.packs;
CREATE TRIGGER trg_packs_updated_at
  BEFORE UPDATE ON public.packs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. Explicit Data API Privileges (GRANTs)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE public.admin_users FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.admin_users TO authenticated;

REVOKE ALL ON TABLE public.categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categories TO authenticated;

REVOKE ALL ON TABLE public.products FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;

REVOKE ALL ON TABLE public.packs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.packs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.packs TO authenticated;

REVOKE ALL ON TABLE public.pack_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.pack_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.pack_items TO authenticated;

REVOKE ALL ON TABLE public.store_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.store_settings TO anon;
GRANT SELECT, UPDATE ON TABLE public.store_settings TO authenticated;

-- 12. Enable Row Level Security (RLS) on All Tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pack_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- 13. RLS Policies
-- 13a. admin_users: Read-only self-check for active admins; zero client writes
DROP POLICY IF EXISTS admin_users_self_select ON public.admin_users;
CREATE POLICY admin_users_self_select
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND is_active = true);

-- 13b. categories
DROP POLICY IF EXISTS categories_public_select ON public.categories;
CREATE POLICY categories_public_select
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (is_visible = true);

DROP POLICY IF EXISTS categories_admin_select ON public.categories;
CREATE POLICY categories_admin_select
  ON public.categories
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS categories_admin_insert ON public.categories;
CREATE POLICY categories_admin_insert
  ON public.categories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS categories_admin_update ON public.categories;
CREATE POLICY categories_admin_update
  ON public.categories
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS categories_admin_delete ON public.categories;
CREATE POLICY categories_admin_delete
  ON public.categories
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 13c. products
DROP POLICY IF EXISTS products_public_select ON public.products;
CREATE POLICY products_public_select
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (
    is_visible = true
    AND EXISTS (
      SELECT 1
      FROM public.categories c
      WHERE c.slug = category_slug
        AND c.is_visible = true
    )
  );

DROP POLICY IF EXISTS products_admin_select ON public.products;
CREATE POLICY products_admin_select
  ON public.products
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS products_admin_insert ON public.products;
CREATE POLICY products_admin_insert
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_update ON public.products;
CREATE POLICY products_admin_update
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_delete ON public.products;
CREATE POLICY products_admin_delete
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 13d. packs
DROP POLICY IF EXISTS packs_public_select ON public.packs;
CREATE POLICY packs_public_select
  ON public.packs
  FOR SELECT
  TO anon, authenticated
  USING (is_visible = true);

DROP POLICY IF EXISTS packs_admin_select ON public.packs;
CREATE POLICY packs_admin_select
  ON public.packs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS packs_admin_insert ON public.packs;
CREATE POLICY packs_admin_insert
  ON public.packs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS packs_admin_update ON public.packs;
CREATE POLICY packs_admin_update
  ON public.packs
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS packs_admin_delete ON public.packs;
CREATE POLICY packs_admin_delete
  ON public.packs
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 13e. pack_items
DROP POLICY IF EXISTS pack_items_public_select ON public.pack_items;
CREATE POLICY pack_items_public_select
  ON public.pack_items
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.packs pk
      WHERE pk.id = pack_id
        AND pk.is_visible = true
    )
    AND EXISTS (
      SELECT 1
      FROM public.products pr
      WHERE pr.id = product_id
        AND pr.is_visible = true
    )
  );

DROP POLICY IF EXISTS pack_items_admin_select ON public.pack_items;
CREATE POLICY pack_items_admin_select
  ON public.pack_items
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS pack_items_admin_insert ON public.pack_items;
CREATE POLICY pack_items_admin_insert
  ON public.pack_items
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS pack_items_admin_update ON public.pack_items;
CREATE POLICY pack_items_admin_update
  ON public.pack_items
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS pack_items_admin_delete ON public.pack_items;
CREATE POLICY pack_items_admin_delete
  ON public.pack_items
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 13f. store_settings
DROP POLICY IF EXISTS store_settings_public_select ON public.store_settings;
CREATE POLICY store_settings_public_select
  ON public.store_settings
  FOR SELECT
  TO anon, authenticated
  USING (id = 1);

DROP POLICY IF EXISTS store_settings_admin_update ON public.store_settings;
CREATE POLICY store_settings_admin_update
  ON public.store_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 14. Supabase Storage Bucket & Policies (product-images: JPG, PNG, WebP, max 5MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS product_images_public_read ON storage.objects;
CREATE POLICY product_images_public_read
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS product_images_admin_insert ON storage.objects;
CREATE POLICY product_images_admin_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS product_images_admin_update ON storage.objects;
CREATE POLICY product_images_admin_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS product_images_admin_delete ON storage.objects;
CREATE POLICY product_images_admin_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());

-- ============================================================================
-- 15. INITIAL IDEMPOTENT DATA IMPORT (Real Project Catalog — Zero Fabricated Fields)
-- ============================================================================

-- 15a. 8 Categories
INSERT INTO public.categories (slug, name, description, is_visible, sort_order)
VALUES
  ('honey', 'العسل', 'أنواع العسل الحر الطبيعي وشمع العسل المغربي', true, 1),
  ('oils', 'الزيوت', 'زيت الأركان وزيت الزيتون المغربي الأصيل', true, 2),
  ('amlou', 'أملو', 'أملو باللوز، بزريعة اليقطين وبالزيت البلدية', true, 3),
  ('dates', 'التمور', 'تمور المجهول المغربية الفاخرة', true, 4),
  ('nuts', 'المكسرات', 'المكسرات المختارة والمكسرات بالعسل الحر', true, 5),
  ('bee-products', 'منتجات النحل', 'حبوب اللقاح وخيرات المناحل الطبيعية', true, 6),
  ('saffron', 'الزعفران', 'خيوط الزعفران المغربي الحر', true, 7),
  ('blends', 'الخلطات والمكملات', 'الخلطات العشبية والمكملات الطبيعية المختارة', true, 8)
ON CONFLICT (slug) DO NOTHING;

-- 15b. 23 Existing Products
INSERT INTO public.products (
  slug, name, order_value, category_slug, description, image_path, image_alt,
  price_mad, previous_price_mad, weight_label, packaging_ref, ingredients,
  availability_status, featured_in_all, is_sensitive_interest,
  is_available, is_visible, display_order
)
VALUES
  ('honey', 'العسل الحر', 'العسل الحر', 'honey', 'عسل حر طبيعي.', '/assets/images/product-honey.webp', 'العسل الحر الطبيعي المغربي مع قرص الشمع', NULL, NULL, NULL, NULL, NULL, NULL, true, false, true, true, 1),
  ('olive-oil', 'زيت الزيتون', 'زيت الزيتون', 'oils', 'زيت زيتون بلدي.', '/assets/images/product-olive-oil.webp', 'زيت الزيتون المغربي البلدي في قنينة زجاجية مع حبات الزيتون', NULL, NULL, NULL, NULL, NULL, NULL, true, false, true, true, 2),
  ('argan-oil', 'زيت الأركان', 'زيت الأركان', 'oils', 'زيت أركان طبيعي.', '/assets/images/product-argan-oil.webp', 'زيت الأركان المغربي الطبيعي مع ثمار الأركان', NULL, NULL, NULL, NULL, NULL, NULL, true, false, true, true, 3),
  ('dates', 'التمور', 'التمور', 'dates', 'تمور فاخرة ومنتجات طبيعية أخرى.', '/assets/images/product-dates.webp', 'تمور مغربية فاخرة في وعاء خشبي', NULL, NULL, NULL, NULL, NULL, NULL, true, false, true, true, 4),
  ('amlou', 'أملو', 'أملو', 'amlou', 'أملو مغربي طبيعي بمذاق تقليدي أصيل.', '/assets/images/product-amlou.webp', 'أملو مغربي طبيعي من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 5),
  ('amlou-almond', 'أملو باللوز', 'أملو باللوز', 'amlou', 'أملو باللوز 100% طبيعي بمذاق أصيل.', '/assets/images/product-amlou.webp', 'أملو باللوز طبيعي من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, true, false, true, true, 6),
  ('nuts', 'المكسرات', 'المكسرات', 'nuts', 'مكسرات وبذور طبيعية مختارة بعناية.', '/assets/images/product-nuts.webp', 'مكسرات ولوز وبذور طبيعية من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 7),
  ('honey-nuts', 'المكسرات بالعسل', 'المكسرات بالعسل', 'nuts', 'مزيج طبيعي من العسل والمكسرات المختارة.', '/assets/images/product-honey-nuts.webp', 'المكسرات بالعسل الحر من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 8),
  ('testosterone-mix', 'خلطة التستوستيرون', 'خلطة التستوستيرون', 'blends', 'خلطة طبيعية مميزة بمكونات مختارة بعناية.', '/assets/images/product-testosterone.webp', 'خلطة التستوستيرون الطبيعية من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, false, true, true, true, 9),
  ('herbal-digestive', 'خلطة بومزوي', 'خلطة بومزوي', 'blends', 'مكمل طبيعي بمكونات نباتية مختارة.', '/assets/images/product-digestive.webp', 'خلطة بومزوي مكمل عشبي طبيعي من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, false, true, true, true, 10),
  ('natural-supplement', 'مكمل غذائي طبيعي', 'مكمل غذائي طبيعي', 'blends', 'مكمل غذائي طبيعي لدعم النشاط والحيوية.', '/assets/images/product-supplement.webp', 'مكمل غذائي طبيعي مع اللوز والعسل من المزياني بيو', NULL, NULL, NULL, NULL, NULL, NULL, false, true, true, true, 11),
  ('honeycomb', 'شمع العسل الطبيعي', 'شمع العسل الطبيعي', 'honey', 'أقراص شمع العسل من خيرات النحل.', '/assets/images/honeycomb.webp', 'أقراص شمع العسل الطبيعي من خيرات النحل', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 12),
  ('thyme-honey', 'عسل الزعتر', 'عسل الزعتر', 'honey', 'عسل الزعتر بمذاقه المميز.', '/assets/images/thyme-honey.webp', 'برطمان عسل الزعتر الطبيعي', NULL, NULL, '1 كلغ', 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', NULL, NULL, false, false, true, true, 13),
  ('euphorbia-honey', 'عسل الدغموس', 'عسل الدغموس', 'honey', 'عسل الدغموس بمذاق غني ومميز.', '/assets/images/euphorbia-honey.webp', 'برطمان عسل الدغموس الطبيعي المغربي', NULL, NULL, '1 كلغ', 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', NULL, NULL, false, false, true, true, 14),
  ('orange-honey', 'عسل البرتقال', 'عسل البرتقال', 'honey', 'عسل البرتقال بمذاقه المميز.', '/assets/images/orange-honey.webp', 'عبوة عسل البرتقال الطبيعي مع ثمار البرتقال', NULL, NULL, '1 كلغ', 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', NULL, NULL, false, false, true, true, 15),
  ('herbal-honey', 'عسل الأعشاب', 'عسل الأعشاب', 'honey', 'عسل الأعشاب بمذاق مميز.', '/assets/images/herbal-honey.webp', 'برطمان عسل الأعشاب الطبيعي داخل إطار خشبي سداسي', NULL, NULL, '1 كلغ', 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', NULL, NULL, false, false, true, true, 16),
  ('carob-honey', 'عسل الخروب', 'عسل الخروب', 'honey', 'عسل الخروب بمذاق غني.', '/assets/images/carob-honey.webp', 'عبوة عسل الخروب بغطاء برتقالي داخل رف سداسي', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 17),
  ('thistle-honey', 'عسل الشوكيات', 'عسل الشوكيات', 'honey', 'عسل الشوكيات بمذاقه الخاص.', '/assets/images/thistle-honey.webp', 'برطمان عسل الشوكيات الطبيعي مع أزهار الشوك', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 18),
  ('bee-pollen', 'حبوب اللقاح', 'حبوب اللقاح', 'bee-products', 'حبوب اللقاح من منتجات النحل.', '/assets/images/bee-pollen.webp', 'حبوب اللقاح الطبيعية في برطمان زجاجي بغطاء ذهبي', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 19),
  ('saffron', 'الزعفران', 'الزعفران', 'saffron', 'زعفران بخيوط حمراء ومذاق مميز.', '/assets/images/saffron.webp', 'علب شفافة مملوءة بخيوط الزعفران الحمراء على طاولة المتجر', NULL, NULL, NULL, NULL, NULL, NULL, true, false, true, true, 20),
  ('medjool-dates', 'تمر المجهول', 'تمر المجهول', 'dates', 'تمر المجهول بتعبئة عملية ومذاق مميز.', '/assets/images/medjool-dates.webp', 'تمور المجهول في العلبة المغربية الصفراء والبيضاء', NULL, NULL, '1 كلغ', 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', NULL, NULL, false, false, true, true, 21),
  ('pumpkin-seed-amlou', 'أملو بزريعة اليقطين', 'أملو بزريعة اليقطين', 'amlou', 'أملو بزريعة اليقطين بمذاق مميز.', '/assets/images/pumpkin-seed-amlou.webp', 'برطمان أملو بزريعة اليقطين بغطاء ذهبي داخل رف خشبي', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 22),
  ('almond-traditional-oil-amlou', 'أملو باللوز والزيت البلدية', 'أملو باللوز والزيت البلدية', 'amlou', 'أملو باللوز والزيت البلدية بمذاق أصيل.', '/assets/images/almond-traditional-oil-amlou.webp', 'برطمان أملو باللوز وزيت البلدية من المزياني بيو مع اللوز وقنينة زيت', NULL, NULL, NULL, NULL, NULL, NULL, false, false, true, true, 23)
ON CONFLICT (slug) DO NOTHING;

-- 15c. 3 Existing Packs
INSERT INTO public.packs (slug, name, note, price_mad, is_available, is_visible, display_order)
VALUES
  ('pack-breakfast', 'باقة الفطور المغربي', 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن', NULL, true, true, 1),
  ('pack-oils', 'باقة الزيوت المغربية', 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن', NULL, true, true, 2),
  ('pack-honey-nuts', 'باقة العسل والمكسرات', 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن', NULL, true, true, 3)
ON CONFLICT (slug) DO NOTHING;

-- 15d. Relational Pack Items
INSERT INTO public.pack_items (pack_id, product_id, sort_order)
SELECT pk.id, pr.id, v.sort_order
FROM (
  VALUES
    ('pack-breakfast', 'honey', 1),
    ('pack-breakfast', 'amlou-almond', 2),
    ('pack-breakfast', 'olive-oil', 3),
    ('pack-oils', 'olive-oil', 1),
    ('pack-oils', 'argan-oil', 2),
    ('pack-honey-nuts', 'honey', 1),
    ('pack-honey-nuts', 'nuts', 2),
    ('pack-honey-nuts', 'honey-nuts', 3)
) AS v(pack_slug, product_slug, sort_order)
JOIN public.packs pk ON pk.slug = v.pack_slug
JOIN public.products pr ON pr.slug = v.product_slug
ON CONFLICT (pack_id, product_id) DO NOTHING;

-- 15e. Store Settings (Real WhatsApp & Social URLs)
INSERT INTO public.store_settings (
  id, store_name_ar, store_name_en, whatsapp_number, display_phone,
  working_hours, city, canonical_url, instagram_url, facebook_url, tiktok_url
)
VALUES (
  1,
  'المزياني بيو',
  'ELMEZYANY BIO',
  '212666634676',
  '0666634676',
  'من 7:30 صباحًا إلى 12:00 ليلاً',
  'الجديدة / تارودانت، المغرب',
  'https://elmezyany-bio-murex.vercel.app',
  'https://www.instagram.com/elmezyanybio/',
  'https://www.facebook.com/elmezyanybio/',
  'https://www.tiktok.com/@elmezyanybio'
)
ON CONFLICT (id) DO NOTHING;

COMMIT;
