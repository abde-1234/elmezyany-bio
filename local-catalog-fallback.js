/* =========================================================
   ELMEZYANY BIO | المزياني بيو — Local Fallback Catalog Store
   Used only when VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY
   are not configured in the environment. Mirrors TASK_02_SETUP.sql.
   ========================================================= */

const LOCAL_STORE_KEY = 'elmezyany_bio_local_store_v1';
const LOCAL_ADMIN_SESSION_KEY = 'elmezyany_bio_local_admin_session_v1';

const SEED_CATEGORIES = [
  { id: 'cat-honey', slug: 'honey', name: 'العسل', description: 'أنواع العسل الحر الطبيعي وشمع العسل المغربي', is_visible: true, sort_order: 1, updated_at: '2026-01-01' },
  { id: 'cat-oils', slug: 'oils', name: 'الزيوت', description: 'زيت الأركان وزيت الزيتون المغربي الأصيل', is_visible: true, sort_order: 2, updated_at: '2026-01-01' },
  { id: 'cat-amlou', slug: 'amlou', name: 'أملو', description: 'أملو باللوز، بزريعة اليقطين وبالزيت البلدية', is_visible: true, sort_order: 3, updated_at: '2026-01-01' },
  { id: 'cat-dates', slug: 'dates', name: 'التمور', description: 'تمور المجهول المغربية الفاخرة', is_visible: true, sort_order: 4, updated_at: '2026-01-01' },
  { id: 'cat-nuts', slug: 'nuts', name: 'المكسرات', description: 'المكسرات المختارة والمكسرات بالعسل الحر', is_visible: true, sort_order: 5, updated_at: '2026-01-01' },
  { id: 'cat-bee-products', slug: 'bee-products', name: 'منتجات النحل', description: 'حبوب اللقاح وخيرات المناحل الطبيعية', is_visible: true, sort_order: 6, updated_at: '2026-01-01' },
  { id: 'cat-saffron', slug: 'saffron', name: 'الزعفران', description: 'خيوط الزعفران المغربي الحر', is_visible: true, sort_order: 7, updated_at: '2026-01-01' },
  { id: 'cat-blends', slug: 'blends', name: 'الخلطات والمكملات', description: 'الخلطات العشبية والمكملات الطبيعية المختارة', is_visible: true, sort_order: 8, updated_at: '2026-01-01' },
];

const SEED_PRODUCTS = [
  { id: 'prod-honey', slug: 'honey', name: 'العسل الحر', order_value: 'العسل الحر', category_slug: 'honey', description: 'عسل حر طبيعي.', image_path: '/assets/images/product-honey.webp', image_alt: 'العسل الحر الطبيعي المغربي مع قرص الشمع', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: true, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 1, updated_at: '2026-01-01' },
  { id: 'prod-olive-oil', slug: 'olive-oil', name: 'زيت الزيتون', order_value: 'زيت الزيتون', category_slug: 'oils', description: 'زيت زيتون بلدي.', image_path: '/assets/images/product-olive-oil.webp', image_alt: 'زيت الزيتون المغربي البلدي في قنينة زجاجية مع حبات الزيتون', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: true, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 2, updated_at: '2026-01-01' },
  { id: 'prod-argan-oil', slug: 'argan-oil', name: 'زيت الأركان', order_value: 'زيت الأركان', category_slug: 'oils', description: 'زيت أركان طبيعي.', image_path: '/assets/images/product-argan-oil.webp', image_alt: 'زيت الأركان المغربي الطبيعي مع ثمار الأركان', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: true, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 3, updated_at: '2026-01-01' },
  { id: 'prod-dates', slug: 'dates', name: 'التمور', order_value: 'التمور', category_slug: 'dates', description: 'تمور فاخرة ومنتجات طبيعية أخرى.', image_path: '/assets/images/product-dates.webp', image_alt: 'تمور مغربية فاخرة في وعاء خشبي', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: true, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 4, updated_at: '2026-01-01' },
  { id: 'prod-amlou', slug: 'amlou', name: 'أملو', order_value: 'أملو', category_slug: 'amlou', description: 'أملو مغربي طبيعي بمذاق تقليدي أصيل.', image_path: '/assets/images/product-amlou.webp', image_alt: 'أملو مغربي طبيعي من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 5, updated_at: '2026-01-01' },
  { id: 'prod-amlou-almond', slug: 'amlou-almond', name: 'أملو باللوز', order_value: 'أملو باللوز', category_slug: 'amlou', description: 'أملو باللوز 100% طبيعي بمذاق أصيل.', image_path: '/assets/images/product-amlou.webp', image_alt: 'أملو باللوز طبيعي من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: true, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 6, updated_at: '2026-01-01' },
  { id: 'prod-nuts', slug: 'nuts', name: 'المكسرات', order_value: 'المكسرات', category_slug: 'nuts', description: 'مكسرات وبذور طبيعية مختارة بعناية.', image_path: '/assets/images/product-nuts.webp', image_alt: 'مكسرات ولوز وبذور طبيعية من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 7, updated_at: '2026-01-01' },
  { id: 'prod-honey-nuts', slug: 'honey-nuts', name: 'المكسرات بالعسل', order_value: 'المكسرات بالعسل', category_slug: 'nuts', description: 'مزيج طبيعي من العسل والمكسرات المختارة.', image_path: '/assets/images/product-honey-nuts.webp', image_alt: 'المكسرات بالعسل الحر من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 8, updated_at: '2026-01-01' },
  { id: 'prod-testosterone-mix', slug: 'testosterone-mix', name: 'خلطة التستوستيرون', order_value: 'خلطة التستوستيرون', category_slug: 'blends', description: 'خلطة طبيعية مميزة بمكونات مختارة بعناية.', image_path: '/assets/images/product-testosterone.webp', image_alt: 'خلطة التستوستيرون الطبيعية من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: true, is_available: true, is_visible: true, display_order: 9, updated_at: '2026-01-01' },
  { id: 'prod-herbal-digestive', slug: 'herbal-digestive', name: 'خلطة بومزوي', order_value: 'خلطة بومزوي', category_slug: 'blends', description: 'مكمل طبيعي بمكونات نباتية مختارة.', image_path: '/assets/images/product-digestive.webp', image_alt: 'خلطة بومزوي مكمل عشبي طبيعي من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: true, is_available: true, is_visible: true, display_order: 10, updated_at: '2026-01-01' },
  { id: 'prod-natural-supplement', slug: 'natural-supplement', name: 'مكمل غذائي طبيعي', order_value: 'مكمل غذائي طبيعي', category_slug: 'blends', description: 'مكمل غذائي طبيعي لدعم النشاط والحيوية.', image_path: '/assets/images/product-supplement.webp', image_alt: 'مكمل غذائي طبيعي مع اللوز والعسل من المزياني بيو', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: true, is_available: true, is_visible: true, display_order: 11, updated_at: '2026-01-01' },
  { id: 'prod-honeycomb', slug: 'honeycomb', name: 'شمع العسل الطبيعي', order_value: 'شمع العسل الطبيعي', category_slug: 'honey', description: 'أقراص شمع العسل من خيرات النحل.', image_path: '/assets/images/honeycomb.webp', image_alt: 'أقراص شمع العسل الطبيعي من خيرات النحل', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 12, updated_at: '2026-01-01' },
  { id: 'prod-thyme-honey', slug: 'thyme-honey', name: 'عسل الزعتر', order_value: 'عسل الزعتر', category_slug: 'honey', description: 'عسل الزعتر بمذاقه المميز.', image_path: '/assets/images/thyme-honey.webp', image_alt: 'برطمان عسل الزعتر الطبيعي', price_mad: null, previous_price_mad: null, weight_label: '1 كلغ', packaging_ref: 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 13, updated_at: '2026-01-01' },
  { id: 'prod-euphorbia-honey', slug: 'euphorbia-honey', name: 'عسل الدغموس', order_value: 'عسل الدغموس', category_slug: 'honey', description: 'عسل الدغموس بمذاق غني ومميز.', image_path: '/assets/images/euphorbia-honey.webp', image_alt: 'برطمان عسل الدغموس الطبيعي المغربي', price_mad: null, previous_price_mad: null, weight_label: '1 كلغ', packaging_ref: 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 14, updated_at: '2026-01-01' },
  { id: 'prod-orange-honey', slug: 'orange-honey', name: 'عسل البرتقال', order_value: 'عسل البرتقال', category_slug: 'honey', description: 'عسل البرتقال بمذاقه المميز.', image_path: '/assets/images/orange-honey.webp', image_alt: 'عبوة عسل البرتقال الطبيعي مع ثمار البرتقال', price_mad: null, previous_price_mad: null, weight_label: '1 كلغ', packaging_ref: 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 15, updated_at: '2026-01-01' },
  { id: 'prod-herbal-honey', slug: 'herbal-honey', name: 'عسل الأعشاب', order_value: 'عسل الأعشاب', category_slug: 'honey', description: 'عسل الأعشاب بمذاق مميز.', image_path: '/assets/images/herbal-honey.webp', image_alt: 'برطمان عسل الأعشاب الطبيعي داخل إطار خشبي سداسي', price_mad: null, previous_price_mad: null, weight_label: '1 كلغ', packaging_ref: 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 16, updated_at: '2026-01-01' },
  { id: 'prod-carob-honey', slug: 'carob-honey', name: 'عسل الخروب', order_value: 'عسل الخروب', category_slug: 'honey', description: 'عسل الخروب بمذاق غني.', image_path: '/assets/images/carob-honey.webp', image_alt: 'عبوة عسل الخروب بغطاء برتقالي داخل رف سداسي', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 17, updated_at: '2026-01-01' },
  { id: 'prod-thistle-honey', slug: 'thistle-honey', name: 'عسل الشوكيات', order_value: 'عسل الشوكيات', category_slug: 'honey', description: 'عسل الشوكيات بمذاقه الخاص.', image_path: '/assets/images/thistle-honey.webp', image_alt: 'برطمان عسل الشوكيات الطبيعي مع أزهار الشوك', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 18, updated_at: '2026-01-01' },
  { id: 'prod-bee-pollen', slug: 'bee-pollen', name: 'حبوب اللقاح', order_value: 'حبوب اللقاح', category_slug: 'bee-products', description: 'حبوب اللقاح من منتجات النحل.', image_path: '/assets/images/bee-pollen.webp', image_alt: 'حبوب اللقاح الطبيعية في برطمان زجاجي بغطاء ذهبي', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 19, updated_at: '2026-01-01' },
  { id: 'prod-saffron', slug: 'saffron', name: 'الزعفران', order_value: 'الزعفران', category_slug: 'saffron', description: 'زعفران بخيوط حمراء ومذاق مميز.', image_path: '/assets/images/saffron.webp', image_alt: 'علب شفافة مملوءة بخيوط الزعفران الحمراء على طاولة المتجر', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: true, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 20, updated_at: '2026-01-01' },
  { id: 'prod-medjool-dates', slug: 'medjool-dates', name: 'تمر المجهول', order_value: 'تمر المجهول', category_slug: 'dates', description: 'تمر المجهول بتعبئة عملية ومذاق مميز.', image_path: '/assets/images/medjool-dates.webp', image_alt: 'تمور المجهول في العلبة المغربية الصفراء والبيضاء', price_mad: null, previous_price_mad: null, weight_label: '1 كلغ', packaging_ref: 'مرجع العبوة الظاهرة في الصورة: 1 كلغ (تأكد من التوفر والأحجام عبر واتساب)', ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 21, updated_at: '2026-01-01' },
  { id: 'prod-pumpkin-seed-amlou', slug: 'pumpkin-seed-amlou', name: 'أملو بزريعة اليقطين', order_value: 'أملو بزريعة اليقطين', category_slug: 'amlou', description: 'أملو بزريعة اليقطين بمذاق مميز.', image_path: '/assets/images/pumpkin-seed-amlou.webp', image_alt: 'برطمان أملو بزريعة اليقطين بغطاء ذهبي داخل رف خشبي', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 22, updated_at: '2026-01-01' },
  { id: 'prod-almond-traditional-oil-amlou', slug: 'almond-traditional-oil-amlou', name: 'أملو باللوز والزيت البلدية', order_value: 'أملو باللوز والزيت البلدية', category_slug: 'amlou', description: 'أملو باللوز والزيت البلدية بمذاق أصيل.', image_path: '/assets/images/almond-traditional-oil-amlou.webp', image_alt: 'برطمان أملو باللوز وزيت البلدية من المزياني بيو مع اللوز وقنينة زيت', price_mad: null, previous_price_mad: null, weight_label: null, packaging_ref: null, ingredients: null, availability_status: null, featured_in_all: false, is_sensitive_interest: false, is_available: true, is_visible: true, display_order: 23, updated_at: '2026-01-01' },
];

const SEED_PACKS = [
  { id: 'pack-breakfast', slug: 'pack-breakfast', name: 'باقة الفطور المغربي', note: 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن', price_mad: null, is_available: true, is_visible: true, display_order: 1, updated_at: '2026-01-01' },
  { id: 'pack-oils', slug: 'pack-oils', name: 'باقة الزيوت المغربية', note: 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن', price_mad: null, is_available: true, is_visible: true, display_order: 2, updated_at: '2026-01-01' },
  { id: 'pack-honey-nuts', slug: 'pack-honey-nuts', name: 'باقة العسل والمكسرات', note: 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن', price_mad: null, is_available: true, is_visible: true, display_order: 3, updated_at: '2026-01-01' },
];

const SEED_PACK_ITEMS = [
  { id: 'pi-1', pack_id: 'pack-breakfast', product_id: 'prod-honey', sort_order: 1 },
  { id: 'pi-2', pack_id: 'pack-breakfast', product_id: 'prod-amlou-almond', sort_order: 2 },
  { id: 'pi-3', pack_id: 'pack-breakfast', product_id: 'prod-olive-oil', sort_order: 3 },
  { id: 'pi-4', pack_id: 'pack-oils', product_id: 'prod-olive-oil', sort_order: 1 },
  { id: 'pi-5', pack_id: 'pack-oils', product_id: 'prod-argan-oil', sort_order: 2 },
  { id: 'pi-6', pack_id: 'pack-honey-nuts', product_id: 'prod-honey', sort_order: 1 },
  { id: 'pi-7', pack_id: 'pack-honey-nuts', product_id: 'prod-nuts', sort_order: 2 },
  { id: 'pi-8', pack_id: 'pack-honey-nuts', product_id: 'prod-honey-nuts', sort_order: 3 },
];

const SEED_SETTINGS = {
  id: 1,
  store_name_ar: 'المزياني بيو',
  store_name_en: 'ELMEZYANY BIO',
  whatsapp_number: '212666634676',
  display_phone: '0666634676',
  working_hours: 'من 7:30 صباحًا إلى 12:00 ليلاً',
  city: 'الجديدة / تارودانت، المغرب',
  canonical_url: 'https://www.elmezyanybio.com',
  instagram_url: 'https://www.instagram.com/elmezyanybio/',
  facebook_url: 'https://www.facebook.com/elmezyanybio/',
  tiktok_url: 'https://www.tiktok.com/@elmezyanybio',
  updated_at: '2026-01-01',
};

let memoryStore = null;

function createSeedStore() {
  return {
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    packs: structuredClone(SEED_PACKS),
    pack_items: structuredClone(SEED_PACK_ITEMS),
    store_settings: structuredClone(SEED_SETTINGS),
  };
}

export function readLocalStore() {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.categories) && Array.isArray(parsed.products)) {
        memoryStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  if (!memoryStore) {
    memoryStore = createSeedStore();
  }
  return memoryStore;
}

export function writeLocalStore(nextStore) {
  memoryStore = nextStore;
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(nextStore));
  } catch {
    // Ignore quota / private browsing errors
  }
  return nextStore;
}

export function getLocalAdminSession() {
  try {
    const raw = sessionStorage.getItem(LOCAL_ADMIN_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalAdminSession(profile) {
  try {
    if (profile) {
      sessionStorage.setItem(LOCAL_ADMIN_SESSION_KEY, JSON.stringify(profile));
    } else {
      sessionStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage error
  }
}
