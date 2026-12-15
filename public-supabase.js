/* =========================================================
   ELMEZYANY BIO | المزياني بيو — Public Storefront Supabase Client
   Read-only public catalog synchronization using Vite Publishable Key.
   Zero secrets, zero service_role, zero admin_users access.
   ========================================================= */

import { createClient } from '@supabase/supabase-js';
import { readLocalStore } from './local-catalog-fallback.js';

export const FALLBACK_PRODUCT_IMAGE = '/assets/images/product-honey.webp';

export const DEFAULT_STORE_SETTINGS = {
  storeNameAr: 'المزياني بيو',
  storeNameEn: 'ELMEZYANY BIO',
  whatsappNumber: '212666634676',
  displayPhone: '0666634676',
  workingHours: 'من 7:30 صباحًا إلى 12:00 ليلاً',
  city: 'الجديدة / تارودانت، المغرب',
  canonicalUrl: 'https://www.elmezyanybio.com',
  instagramUrl: 'https://www.instagram.com/elmezyanybio/',
  facebookUrl: 'https://www.facebook.com/elmezyanybio/',
  tiktokUrl: 'https://www.tiktok.com/@elmezyanybio',
};

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isPublicSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

function fetchWithTimeout(input, init = {}) {
  if (init?.signal) {
    return fetch(input, init);
  }
  const timeoutSignal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(8000)
      : undefined;
  return fetch(input, timeoutSignal ? { ...init, signal: timeoutSignal } : init);
}

export const publicSupabase = isPublicSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: fetchWithTimeout,
      },
    })
  : null;

export function resolveStorefrontImageUrl(rawPath) {
  const value = String(rawPath || '').trim();
  if (!value) return FALLBACK_PRODUCT_IMAGE;
  if (/^https?:\/\//i.test(value) || value.startsWith('data:')) {
    return value;
  }
  if (value.startsWith('./assets/')) {
    return `/${value.slice(2)}`;
  }
  if (value.startsWith('assets/')) {
    return `/${value}`;
  }
  return value;
}

function normalizePrice(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function mapCategoryRow(row) {
  return {
    id: row.id,
    slug: String(row.slug || '').trim(),
    name: String(row.name || '').trim(),
    description: row.description || '',
    isVisible: Boolean(row.is_visible),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapProductRow(row, categoryNameMap) {
  const categorySlug = String(row.category_slug || '').trim();
  const weightLabel = String(row.weight_label || '').trim();
  const isAvailable = Boolean(row.is_available);

  return {
    id: String(row.slug || row.id).trim(),
    dbId: row.id,
    slug: String(row.slug || '').trim(),
    name: String(row.name || '').trim(),
    orderValue: String(row.order_value || row.name || '').trim(),
    category: categorySlug,
    categoryLabel: categoryNameMap.get(categorySlug) || categorySlug,
    desc: String(row.description || '').trim(),
    image: resolveStorefrontImageUrl(row.image_path),
    alt: String(row.image_alt || row.name || '').trim(),
    priceMad: normalizePrice(row.price_mad),
    previousPriceMad: normalizePrice(row.previous_price_mad),
    weightLabel,
    weights: weightLabel ? [weightLabel] : [],
    volumes: [],
    variants: [],
    packagingRef: row.packaging_ref ? String(row.packaging_ref).trim() : null,
    ingredients: row.ingredients ? String(row.ingredients).trim() : null,
    availabilityStatus: !isAvailable
      ? 'غير متوفر حالياً'
      : row.availability_status
        ? String(row.availability_status).trim()
        : null,
    isAvailable,
    isVisible: Boolean(row.is_visible),
    isSensitiveInterest: Boolean(row.is_sensitive_interest),
    featuredInAll: Boolean(row.featured_in_all),
    displayOrder: Number(row.display_order ?? 0),
  };
}

function mapPackRow(row, itemsByPackId, productsByDbId) {
  const rawProductIds = itemsByPackId.get(row.id) || [];
  const resolvedItems = rawProductIds
    .map((pid) => productsByDbId[pid])
    .filter(Boolean);

  return {
    id: row.id,
    slug: String(row.slug || row.id).trim(),
    name: String(row.name || '').trim(),
    note:
      String(row.note || '').trim() ||
      'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن',
    priceMad: normalizePrice(row.price_mad),
    isAvailable: Boolean(row.is_available),
    isVisible: Boolean(row.is_visible),
    displayOrder: Number(row.display_order ?? 0),
    items: resolvedItems,
  };
}

function mapSettingsRow(row) {
  if (!row) return { ...DEFAULT_STORE_SETTINGS };
  const cleanWhatsapp = String(row.whatsapp_number || DEFAULT_STORE_SETTINGS.whatsappNumber).replace(/\D+/g, '');
  return {
    storeNameAr: String(row.store_name_ar || DEFAULT_STORE_SETTINGS.storeNameAr).trim(),
    storeNameEn: String(row.store_name_en || DEFAULT_STORE_SETTINGS.storeNameEn).trim(),
    whatsappNumber: cleanWhatsapp.length >= 9 ? cleanWhatsapp : DEFAULT_STORE_SETTINGS.whatsappNumber,
    displayPhone: String(row.display_phone || DEFAULT_STORE_SETTINGS.displayPhone).trim(),
    workingHours: String(row.working_hours || '').trim(),
    city: String(row.city || '').trim(),
    canonicalUrl: String(row.canonical_url || DEFAULT_STORE_SETTINGS.canonicalUrl).trim(),
    instagramUrl: String(row.instagram_url || DEFAULT_STORE_SETTINGS.instagramUrl).trim(),
    facebookUrl: String(row.facebook_url || DEFAULT_STORE_SETTINGS.facebookUrl).trim(),
    tiktokUrl: String(row.tiktok_url || DEFAULT_STORE_SETTINGS.tiktokUrl).trim(),
  };
}

function buildPublicStorefrontResult({
  categoriesRows,
  productsRows,
  packsRows,
  packItemsRows,
  settingsRow,
}) {
  const categories = (categoriesRows || [])
    .map(mapCategoryRow)
    .filter((cat) => cat.isVisible && cat.slug);

  const visibleCategorySlugs = new Set(categories.map((cat) => cat.slug));
  const categoryNameMap = new Map(categories.map((cat) => [cat.slug, cat.name]));

  const products = (productsRows || [])
    .filter((row) => Boolean(row.is_visible) && visibleCategorySlugs.has(String(row.category_slug || '').trim()))
    .map((row) => mapProductRow(row, categoryNameMap));

  const productsByDbId = Object.fromEntries(products.map((p) => [p.dbId, p]));

  const itemsByPackId = new Map();
  (packItemsRows || []).forEach((item) => {
    const list = itemsByPackId.get(item.pack_id) || [];
    list.push(item.product_id);
    itemsByPackId.set(item.pack_id, list);
  });

  const packs = (packsRows || [])
    .filter((row) => Boolean(row.is_visible))
    .map((row) => mapPackRow(row, itemsByPackId, productsByDbId));

  const settings = mapSettingsRow(settingsRow);

  return {
    categories,
    products,
    packs,
    settings,
  };
}

export async function fetchPublicStorefrontData() {
  if (!publicSupabase) {
    const local = readLocalStore();
    return buildPublicStorefrontResult({
      categoriesRows: [...local.categories].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
      productsRows: [...local.products].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)),
      packsRows: [...local.packs].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)),
      packItemsRows: [...local.pack_items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
      settingsRow: local.store_settings,
    });
  }

  const [catsRes, prodsRes, packsRes, packItemsRes, settingsRes] = await Promise.all([
    publicSupabase
      .from('categories')
      .select('id, slug, name, description, is_visible, sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
      .retry(false),
    publicSupabase
      .from('products')
      .select(
        'id, slug, name, order_value, category_slug, description, image_path, image_alt, price_mad, previous_price_mad, weight_label, packaging_ref, ingredients, availability_status, featured_in_all, is_sensitive_interest, is_available, is_visible, display_order'
      )
      .eq('is_visible', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false })
      .retry(false),
    publicSupabase
      .from('packs')
      .select('id, slug, name, note, price_mad, is_available, is_visible, display_order')
      .eq('is_visible', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false })
      .retry(false),
    publicSupabase
      .from('pack_items')
      .select('id, pack_id, product_id, sort_order')
      .order('sort_order', { ascending: true })
      .retry(false),
    publicSupabase
      .from('store_settings')
      .select(
        'id, store_name_ar, store_name_en, whatsapp_number, display_phone, working_hours, city, canonical_url, instagram_url, facebook_url, tiktok_url'
      )
      .eq('id', 1)
      .maybeSingle()
      .retry(false),
  ]);

  if (catsRes.error || prodsRes.error || packsRes.error || packItemsRes.error || settingsRes.error) {
    const firstErr =
      catsRes.error || prodsRes.error || packsRes.error || packItemsRes.error || settingsRes.error;
    throw new Error(firstErr?.message || 'تعذر تحميل بيانات المتجر من الخادم.');
  }

  return buildPublicStorefrontResult({
    categoriesRows: catsRes.data,
    productsRows: prodsRes.data,
    packsRows: packsRes.data,
    packItemsRows: packItemsRes.data,
    settingsRow: settingsRes.data,
  });
}
