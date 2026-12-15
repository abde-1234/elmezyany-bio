-- ============================================================================
-- ELMEZYANY BIO | المزياني بيو — TASK 09: Canonical Domain Update in store_settings
-- Updates canonical_url from legacy Vercel domain to https://www.elmezyanybio.com
-- Safe & idempotent: only updates if canonical_url is NULL, empty, or vercel.app.
-- ============================================================================

UPDATE public.store_settings
SET canonical_url = 'https://www.elmezyanybio.com'
WHERE id = 1
  AND (
    canonical_url IS NULL
    OR trim(canonical_url) = ''
    OR canonical_url LIKE '%vercel.app%'
  );
