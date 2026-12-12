-- ============================================================================
-- ELMEZYANY BIO | المزياني بيو — TASK 02: Database & Security Verification
-- Target Project: https://yfxskebpzylfmbhrrdtf.supabase.co
-- Run in Supabase Dashboard -> SQL Editor AFTER running TASK_02_SETUP.sql
-- Read-only checks + rolled-back RLS probes (zero persistent modifications).
-- ============================================================================

-- 1. Row Counts Summary (Expected: 8 categories, 23 products, 3 packs, 8 pack_items, 1 store_settings)
SELECT 'categories' AS table_name, count(*)::integer AS actual_count, 8 AS expected_min,
  CASE WHEN count(*) >= 8 THEN 'PASS' ELSE 'FAIL' END AS status
FROM public.categories
UNION ALL
SELECT 'products', count(*)::integer, 23,
  CASE WHEN count(*) >= 23 THEN 'PASS' ELSE 'FAIL' END
FROM public.products
UNION ALL
SELECT 'packs', count(*)::integer, 3,
  CASE WHEN count(*) >= 3 THEN 'PASS' ELSE 'FAIL' END
FROM public.packs
UNION ALL
SELECT 'pack_items', count(*)::integer, 8,
  CASE WHEN count(*) >= 8 THEN 'PASS' ELSE 'FAIL' END
FROM public.pack_items
UNION ALL
SELECT 'store_settings', count(*)::integer, 1,
  CASE WHEN count(*) = 1 THEN 'PASS' ELSE 'FAIL' END
FROM public.store_settings
UNION ALL
SELECT 'admin_users', count(*)::integer, 1,
  CASE WHEN count(*) >= 1 THEN 'PASS' ELSE 'ACTION_REQUIRED (add first super_admin per README.md)' END
FROM public.admin_users
ORDER BY table_name;

-- 2. Relational Integrity Checks (Expected: 0 orphan rows in all checks)
SELECT 'products_without_valid_category' AS integrity_check, count(*)::integer AS orphan_count,
  CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END AS status
FROM public.products p
LEFT JOIN public.categories c ON c.slug = p.category_slug
WHERE c.slug IS NULL
UNION ALL
SELECT 'pack_items_without_valid_pack', count(*)::integer,
  CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM public.pack_items pi
LEFT JOIN public.packs pk ON pk.id = pi.pack_id
WHERE pk.id IS NULL
UNION ALL
SELECT 'pack_items_without_valid_product', count(*)::integer,
  CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM public.pack_items pi
LEFT JOIN public.products pr ON pr.id = pi.product_id
WHERE pr.id IS NULL
UNION ALL
SELECT 'products_per_category_summary', count(DISTINCT category_slug)::integer,
  CASE WHEN count(DISTINCT category_slug) = 8 THEN 'PASS' ELSE 'FAIL' END
FROM public.products;

-- 3. Catalog Breakdown by Category & Packs
SELECT
  c.sort_order,
  c.slug AS category_slug,
  c.name AS category_name,
  count(p.id)::integer AS product_count
FROM public.categories c
LEFT JOIN public.products p ON p.category_slug = c.slug
GROUP BY c.sort_order, c.slug, c.name
ORDER BY c.sort_order;

SELECT
  pk.display_order,
  pk.slug AS pack_slug,
  pk.name AS pack_name,
  count(pi.id)::integer AS items_count,
  string_agg(pr.name, ' + ' ORDER BY pi.sort_order) AS included_products
FROM public.packs pk
LEFT JOIN public.pack_items pi ON pi.pack_id = pk.id
LEFT JOIN public.products pr ON pr.id = pi.product_id
GROUP BY pk.display_order, pk.slug, pk.name
ORDER BY pk.display_order;

-- 4. Store Settings Verification (WhatsApp & Social Links)
SELECT
  id,
  store_name_ar,
  store_name_en,
  whatsapp_number,
  display_phone,
  working_hours,
  city,
  instagram_url,
  facebook_url,
  tiktok_url
FROM public.store_settings;

-- 5. Row Level Security (RLS) Enabled Check (All 6 tables must show rls_enabled = true)
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS force_rls,
  CASE WHEN c.relrowsecurity THEN 'PASS' ELSE 'FAIL' END AS status
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN ('admin_users', 'categories', 'products', 'packs', 'pack_items', 'store_settings')
ORDER BY c.relname;

-- 6. Role Grants Audit (anon must only have SELECT; admin_users must have zero client writes)
SELECT
  table_name,
  grantee,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('admin_users', 'categories', 'products', 'packs', 'pack_items', 'store_settings')
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;

-- 7. Active RLS Policies Audit (Public Schema + Storage Objects)
SELECT
  schemaname,
  tablename,
  policyname,
  cmd,
  roles,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE (schemaname = 'public' AND tablename IN ('admin_users', 'categories', 'products', 'packs', 'pack_items', 'store_settings'))
   OR (schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'product_images_%')
ORDER BY schemaname, tablename, policyname;

-- 8. Storage Bucket Configuration Audit
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types,
  CASE
    WHEN id = 'product-images'
      AND public = true
      AND file_size_limit = 5242880
      AND allowed_mime_types @> ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
    THEN 'PASS'
    ELSE 'FAIL'
  END AS status
FROM storage.buckets
WHERE id = 'product-images';

-- 9. Live Security Simulation (Rolled Back — Tests anon & non-admin authenticated isolation)
BEGIN;

DO $$
DECLARE
  v_anon_products_count integer;
  v_anon_admin_count integer;
  v_blocked_anon_product_write boolean := false;
  v_blocked_anon_admin_write boolean := false;
  v_blocked_nonadmin_product_write boolean := false;
  v_blocked_nonadmin_admin_write boolean := false;
BEGIN
  -- Probe A: Anonymous role can read public products, cannot see admin_users, cannot write
  SET LOCAL ROLE anon;

  SELECT count(*) INTO v_anon_products_count FROM public.products;
  IF v_anon_products_count < 23 THEN
    RAISE EXCEPTION 'VERIFICATION FAILED: anon visible product count expected >= 23, got %', v_anon_products_count;
  END IF;

  BEGIN
    SELECT count(*) INTO v_anon_admin_count FROM public.admin_users;
    RAISE EXCEPTION 'SECURITY FAILURE: anon role should not have SELECT privilege on admin_users (got %)', v_anon_admin_count;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: anon SELECT on admin_users blocked by GRANT';
  END;

  BEGIN
    INSERT INTO public.products (slug, name, order_value, category_slug)
    VALUES ('__verify_anon_probe__', 'probe', 'probe', 'honey');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked_anon_product_write := true;
  END;

  IF NOT v_blocked_anon_product_write THEN
    RAISE EXCEPTION 'SECURITY FAILURE: anon role was able to INSERT into public.products';
  END IF;

  BEGIN
    INSERT INTO public.admin_users (user_id, email, role, is_active)
    VALUES ('00000000-0000-0000-0000-000000000001', 'attacker@example.com', 'super_admin', true);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked_anon_admin_write := true;
  END;

  IF NOT v_blocked_anon_admin_write THEN
    RAISE EXCEPTION 'SECURITY FAILURE: anon role was able to INSERT into public.admin_users';
  END IF;

  RESET ROLE;

  -- Probe B: Authenticated user NOT in admin_users is still blocked by RLS
  SET LOCAL ROLE authenticated;
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-000000000099","role":"authenticated"}',
    true
  );

  BEGIN
    INSERT INTO public.products (slug, name, order_value, category_slug)
    VALUES ('__verify_nonadmin_probe__', 'probe', 'probe', 'honey');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked_nonadmin_product_write := true;
  END;

  IF NOT v_blocked_nonadmin_product_write THEN
    RAISE EXCEPTION 'SECURITY FAILURE: non-admin authenticated user was able to INSERT into public.products';
  END IF;

  BEGIN
    INSERT INTO public.admin_users (user_id, email, role, is_active)
    VALUES ('00000000-0000-0000-0000-000000000099', 'escalate@example.com', 'super_admin', true);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked_nonadmin_admin_write := true;
  END;

  IF NOT v_blocked_nonadmin_admin_write THEN
    RAISE EXCEPTION 'SECURITY FAILURE: non-admin authenticated user was able to INSERT into public.admin_users';
  END IF;

  RESET ROLE;
  RAISE NOTICE 'PASS: All anonymous and non-admin RLS isolation probes passed (% public products readable by anon).', v_anon_products_count;
END $$;

ROLLBACK;
