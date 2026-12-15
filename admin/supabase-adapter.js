/* =========================================================
   ELMEZYANY BIO | المزياني بيو — Live Supabase Admin Repository
   Connects Admin Dashboard to Supabase Auth, PostgreSQL (RLS),
   and Storage bucket `product-images` without touching public site.
   ========================================================= */

import { assertSupabaseClient, isSupabaseConfigured } from './supabase-client.js';
import {
  getLocalAdminSession,
  readLocalStore,
  setLocalAdminSession,
  writeLocalStore,
} from '../local-catalog-fallback.js';

export const PRODUCT_IMAGES_BUCKET = 'product-images';

export const SUPABASE_SCHEMA_BLUEPRINT = {
  mode: 'supabase-live',
  readyForSupabase: true,
  publicSiteUntouched: true,
  tables: [
    {
      name: 'categories',
      columns: ['id (uuid)', 'slug (text unique)', 'name (text)', 'description (text)', 'is_visible (bool)', 'sort_order (int)', 'updated_at (timestamptz)'],
    },
    {
      name: 'products',
      columns: ['id (uuid)', 'slug (text unique)', 'name (text)', 'order_value (text)', 'category_slug (text fk)', 'description (text)', 'price_mad (numeric null)', 'weight_label (text)', 'image_path (text)', 'is_available (bool)', 'is_visible (bool)', 'featured_in_all (bool)', 'display_order (int)', 'updated_at (timestamptz)'],
    },
    {
      name: 'packs',
      columns: ['id (uuid)', 'slug (text unique)', 'name (text)', 'note (text)', 'price_mad (numeric null)', 'is_available (bool)', 'is_visible (bool)', 'display_order (int)', 'updated_at (timestamptz)'],
    },
    {
      name: 'pack_items',
      columns: ['id (uuid)', 'pack_id (uuid fk)', 'product_id (uuid fk)', 'sort_order (int)'],
    },
    {
      name: 'store_settings',
      columns: ['id (int pk = 1)', 'store_name_ar (text)', 'store_name_en (text)', 'whatsapp_number (text)', 'display_phone (text)', 'working_hours (text)', 'city (text)', 'instagram_url (text)', 'facebook_url (text)', 'tiktok_url (text)', 'updated_at (timestamptz)'],
    },
    {
      name: 'admin_users',
      columns: ['user_id (uuid pk)', 'email (text)', 'role (admin | super_admin)', 'is_active (bool)'],
    },
  ],
  storageBucket: PRODUCT_IMAGES_BUCKET,
  securityNotes: [
    'الاتصال المباشر بقاعدة البيانات يعتمد فقط على المفتاح العام القابل للنشر (Publishable Key) دون أي مفتاح سري.',
    'المصادقة الفعلية عبر Supabase Auth مع التحقق الصارم من صلاحية الحساب داخل جدول admin_users.',
    'جميع عمليات القراءة والكتابة ورفع الصور محمية بسياسات Row Level Security (RLS) على الخادم.',
  ],
};

export const STORE_IMAGE_LIBRARY = [
  { label: 'العسل الحر', url: '/assets/images/product-honey.webp' },
  { label: 'عسل الزعتر', url: '/assets/images/thyme-honey.webp' },
  { label: 'عسل الدغموس', url: '/assets/images/euphorbia-honey.webp' },
  { label: 'عسل البرتقال', url: '/assets/images/orange-honey.webp' },
  { label: 'عسل الأعشاب', url: '/assets/images/herbal-honey.webp' },
  { label: 'عسل الخروب', url: '/assets/images/carob-honey.webp' },
  { label: 'عسل الشوكيات', url: '/assets/images/thistle-honey.webp' },
  { label: 'شمع العسل الطبيعي', url: '/assets/images/honeycomb.webp' },
  { label: 'حبوب اللقاح', url: '/assets/images/bee-pollen.webp' },
  { label: 'زيت الزيتون', url: '/assets/images/product-olive-oil.webp' },
  { label: 'زيت الأركان', url: '/assets/images/product-argan-oil.webp' },
  { label: 'أملو باللوز', url: '/assets/images/product-amlou.webp' },
  { label: 'أملو بزريعة اليقطين', url: '/assets/images/pumpkin-seed-amlou.webp' },
  { label: 'أملو باللوز والزيت البلدية', url: '/assets/images/almond-traditional-oil-amlou.webp' },
  { label: 'التمور', url: '/assets/images/product-dates.webp' },
  { label: 'تمر المجهول', url: '/assets/images/medjool-dates.webp' },
  { label: 'المكسرات', url: '/assets/images/product-nuts.webp' },
  { label: 'المكسرات بالعسل', url: '/assets/images/product-honey-nuts.webp' },
  { label: 'الزعفران', url: '/assets/images/saffron.webp' },
  { label: 'خلطة التستوستيرون', url: '/assets/images/product-testosterone.webp' },
  { label: 'خلطة بومزوي', url: '/assets/images/product-digestive.webp' },
  { label: 'مكمل غذائي طبيعي', url: '/assets/images/product-supplement.webp' },
];

const DEFAULT_STORE_SETTINGS = {
  storeNameAr: 'المزياني بيو',
  storeNameEn: 'ELMEZYANY BIO',
  whatsappNumber: '212666634676',
  displayPhone: '0666634676',
  workingHours: 'من 7:30 صباحًا إلى 12:00 ليلاً',
  city: 'الجديدة / تارودانت، المغرب',
  instagramUrl: 'https://www.instagram.com/elmezyanybio/',
  facebookUrl: 'https://www.facebook.com/elmezyanybio/',
  tiktokUrl: 'https://www.tiktok.com/@elmezyanybio',
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDateShort(isoValue) {
  if (!isoValue) return todayIso();
  return String(isoValue).slice(0, 10);
}

function makeSlugId(prefix, baseText) {
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  const clean = String(baseText || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return `${prefix}-${clean || 'item'}-${Date.now().toString(36)}-${randomSuffix}`;
}

function translateSupabaseError(error, fallbackMessage) {
  if (!error) return fallbackMessage;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (lower.includes('email not confirmed')) {
    return 'يرجى تأكيد البريد الإلكتروني للحساب قبل تسجيل الدخول.';
  }
  if (lower.includes('too many requests') || error.status === 429) {
    return 'تمت محاولات دخول متكررة. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.';
  }
  if (code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'صلاحية مرفوضة: تأكد من تفعيل الحساب بصلاحية مدير في جدول admin_users.';
  }
  if (code === '23503') {
    return 'لا يمكن إتمام العملية لوجود عناصر أخرى مرتبطة بهذا السجل.';
  }
  if (code === '23505') {
    return 'هذا السجل أو المعرّف موجود مسبقاً في قاعدة البيانات.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'تعذر الاتصال بخادم Supabase. تحقق من اتصال الإنترنت ثم أعد المحاولة.';
  }
  return msg || fallbackMessage;
}

function mapCategoryRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    isVisible: Boolean(row.is_visible),
    sortOrder: Number(row.sort_order ?? 0),
    updatedAt: formatDateShort(row.updated_at),
  };
}

function mapProductRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    orderValue: row.order_value || row.name,
    category: row.category_slug,
    desc: row.description || '',
    priceMad: row.price_mad === null || row.price_mad === undefined ? null : Number(row.price_mad),
    weight: row.weight_label || '',
    image: row.image_path || '/assets/images/product-honey.webp',
    imageAlt: row.image_alt || row.name,
    featuredInAll: Boolean(row.featured_in_all),
    isAvailable: Boolean(row.is_available),
    isVisible: Boolean(row.is_visible),
    displayOrder: Number(row.display_order ?? 0),
    updatedAt: formatDateShort(row.updated_at),
  };
}

function mapPackRow(row, itemProductIds = []) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    productIds: itemProductIds,
    note: row.note || 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن',
    priceMad: row.price_mad === null || row.price_mad === undefined ? null : Number(row.price_mad),
    isAvailable: Boolean(row.is_available),
    isVisible: Boolean(row.is_visible),
    displayOrder: Number(row.display_order ?? 0),
    updatedAt: formatDateShort(row.updated_at),
  };
}

function mapSettingsRow(row) {
  if (!row) return { ...DEFAULT_STORE_SETTINGS };
  return {
    storeNameAr: row.store_name_ar || DEFAULT_STORE_SETTINGS.storeNameAr,
    storeNameEn: row.store_name_en || DEFAULT_STORE_SETTINGS.storeNameEn,
    whatsappNumber: row.whatsapp_number || DEFAULT_STORE_SETTINGS.whatsappNumber,
    displayPhone: row.display_phone || DEFAULT_STORE_SETTINGS.displayPhone,
    workingHours: row.working_hours || '',
    city: row.city || '',
    instagramUrl: row.instagram_url || '',
    facebookUrl: row.facebook_url || '',
    tiktokUrl: row.tiktok_url || '',
    updatedAt: formatDateShort(row.updated_at),
  };
}

export function createAdminRepository() {
  let activityLog = [
    { id: 'act-init', message: 'اتصال مباشر بقاعدة بيانات Supabase جاهز', time: todayIso() },
  ];

  function recordActivity(message) {
    if (!message) return;
    activityLog.unshift({
      id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      message,
      time: todayIso(),
    });
    activityLog = activityLog.slice(0, 15);
  }

  async function verifyAdminProfile(user) {
    if (!user) return null;
    const client = assertSupabaseClient();
    const { data, error } = await client
      .from('admin_users')
      .select('user_id, email, role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      throw new Error(translateSupabaseError(error, 'تعذر التحقق من صلاحيات المدير.'));
    }

    if (!data || !['admin', 'super_admin'].includes(data.role)) {
      return null;
    }

    return {
      userId: data.user_id,
      email: data.email || user.email || '',
      role: data.role,
      isActive: Boolean(data.is_active),
    };
  }

  return {
    schema: SUPABASE_SCHEMA_BLUEPRINT,
    isConfigured: isSupabaseConfigured,
    isDemoMode: !isSupabaseConfigured,

    /* ---------------- Authentication ---------------- */
    async getAuthenticatedAdmin() {
      if (!isSupabaseConfigured) {
        return getLocalAdminSession();
      }
      const client = assertSupabaseClient();
      const { data, error } = await client.auth.getSession();
      if (error) {
        throw new Error(translateSupabaseError(error, 'تعذر التحقق من جلسة الدخول الحالية.'));
      }
      const session = data?.session;
      if (!session?.user) {
        return null;
      }

      const adminProfile = await verifyAdminProfile(session.user);
      if (!adminProfile) {
        await client.auth.signOut();
        return null;
      }
      return adminProfile;
    },

    async signInWithEmail(email, password) {
      const cleanEmail = String(email || '').trim();
      const cleanPassword = String(password || '');
      if (!cleanEmail || !cleanPassword) {
        throw new Error('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      }

      if (!isSupabaseConfigured) {
        const localProfile = {
          userId: 'local-admin',
          email: cleanEmail,
          role: 'super_admin',
          isActive: true,
        };
        setLocalAdminSession(localProfile);
        recordActivity(`تم تسجيل دخول المدير محلياً (${localProfile.email})`);
        return localProfile;
      }

      const client = assertSupabaseClient();
      const { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (error) {
        throw new Error(translateSupabaseError(error, 'تعذر تسجيل الدخول.'));
      }

      const adminProfile = await verifyAdminProfile(data?.user);
      if (!adminProfile) {
        await client.auth.signOut();
        throw new Error('هذا الحساب غير مخوّل للوصول إلى لوحة الإدارة. يجب تفعيله أولاً في جدول admin_users.');
      }

      recordActivity(`تم تسجيل دخول المدير (${adminProfile.email})`);
      return adminProfile;
    },

    async signOut() {
      if (!isSupabaseConfigured) {
        setLocalAdminSession(null);
        return;
      }
      const client = assertSupabaseClient();
      const { error } = await client.auth.signOut();
      if (error) {
        throw new Error(translateSupabaseError(error, 'تعذر تسجيل الخروج.'));
      }
    },

    onAuthStateChange(callback) {
      if (!isSupabaseConfigured) return () => {};
      const client = assertSupabaseClient();
      const { data } = client.auth.onAuthStateChange((event, session) => {
        callback(event, session);
      });
      return () => {
        data?.subscription?.unsubscribe();
      };
    },

    /* ---------------- Snapshot Read ---------------- */
    async getSnapshot() {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const itemsByPack = new Map();
        (local.pack_items || []).forEach((item) => {
          const list = itemsByPack.get(item.pack_id) || [];
          list.push(item.product_id);
          itemsByPack.set(item.pack_id, list);
        });
        return {
          categories: [...(local.categories || [])]
            .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
            .map(mapCategoryRow),
          products: [...(local.products || [])]
            .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
            .map(mapProductRow),
          packs: [...(local.packs || [])]
            .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
            .map((row) => mapPackRow(row, itemsByPack.get(row.id) || [])),
          settings: mapSettingsRow(local.store_settings),
          activityLog: structuredClone(activityLog),
        };
      }
      const client = assertSupabaseClient();

      const [catsRes, prodsRes, packsRes, packItemsRes, settingsRes] = await Promise.all([
        client.from('categories').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('products').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: false }),
        client.from('packs').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: false }),
        client.from('pack_items').select('*').order('sort_order', { ascending: true }),
        client.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (catsRes.error) throw new Error(translateSupabaseError(catsRes.error, 'تعذر تحميل التصنيفات.'));
      if (prodsRes.error) throw new Error(translateSupabaseError(prodsRes.error, 'تعذر تحميل المنتجات.'));
      if (packsRes.error) throw new Error(translateSupabaseError(packsRes.error, 'تعذر تحميل الباقات.'));
      if (packItemsRes.error) throw new Error(translateSupabaseError(packItemsRes.error, 'تعذر تحميل مكونات الباقات.'));
      if (settingsRes.error) throw new Error(translateSupabaseError(settingsRes.error, 'تعذر تحميل إعدادات المتجر.'));

      const itemsByPack = new Map();
      (packItemsRes.data || []).forEach((item) => {
        const list = itemsByPack.get(item.pack_id) || [];
        list.push(item.product_id);
        itemsByPack.set(item.pack_id, list);
      });

      return {
        categories: (catsRes.data || []).map(mapCategoryRow),
        products: (prodsRes.data || []).map(mapProductRow),
        packs: (packsRes.data || []).map((row) => mapPackRow(row, itemsByPack.get(row.id) || [])),
        settings: mapSettingsRow(settingsRes.data),
        activityLog: structuredClone(activityLog),
      };
    },

    /* ---------------- Products CRUD ---------------- */
    async saveProduct(payload) {
      const name = String(payload.name || '').trim();
      const category = String(payload.category || '').trim();
      const desc = String(payload.desc || '').trim();
      if (!name) throw new Error('يرجى إدخال اسم المنتج.');
      if (!category) throw new Error('يرجى اختيار تصنيف المنتج.');
      if (!desc) throw new Error('يرجى إدخال وصف مختصر للمنتج.');

      const priceMad =
        payload.priceOnRequest || payload.priceMad === '' || payload.priceMad === null || payload.priceMad === undefined
          ? null
          : Number(payload.priceMad);

      if (priceMad !== null && (Number.isNaN(priceMad) || priceMad < 0)) {
        throw new Error('يرجى إدخال سعر صحيح بالدرهم أو اختيار السعر عند الطلب.');
      }

      const cleanWeight = String(payload.weight || '').trim() || null;
      const cleanImage = String(payload.image || '').trim() || '/assets/images/product-honey.webp';

      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const now = todayIso();
        if (payload.id) {
          const idx = local.products.findIndex((p) => p.id === payload.id);
          if (idx === -1) throw new Error('تعذر العثور على المنتج المطلوب تعديله.');
          const updated = {
            ...local.products[idx],
            name,
            order_value: name,
            category_slug: category,
            description: desc,
            price_mad: priceMad,
            weight_label: cleanWeight,
            image_path: cleanImage,
            image_alt: name,
            is_available: Boolean(payload.isAvailable),
            is_visible: Boolean(payload.isVisible),
            updated_at: now,
          };
          local.products[idx] = updated;
          writeLocalStore(local);
          recordActivity(`تم تحديث المنتج "${name}" محلياً`);
          return mapProductRow(updated);
        }
        const created = {
          id: makeSlugId('prod-id', name),
          slug: makeSlugId('prod', name),
          name,
          order_value: name,
          category_slug: category,
          description: desc,
          price_mad: priceMad,
          previous_price_mad: null,
          weight_label: cleanWeight,
          packaging_ref: null,
          ingredients: null,
          availability_status: null,
          featured_in_all: false,
          is_sensitive_interest: false,
          image_path: cleanImage,
          image_alt: name,
          is_available: Boolean(payload.isAvailable),
          is_visible: Boolean(payload.isVisible),
          display_order: 0,
          updated_at: now,
        };
        local.products.unshift(created);
        writeLocalStore(local);
        recordActivity(`تمت إضافة المنتج "${name}" محلياً`);
        return mapProductRow(created);
      }

      const client = assertSupabaseClient();

      if (payload.id) {
        const { data, error } = await client
          .from('products')
          .update({
            name,
            order_value: name,
            category_slug: category,
            description: desc,
            price_mad: priceMad,
            weight_label: cleanWeight,
            image_path: cleanImage,
            image_alt: name,
            is_available: Boolean(payload.isAvailable),
            is_visible: Boolean(payload.isVisible),
          })
          .eq('id', payload.id)
          .select('*')
          .single();

        if (error) throw new Error(translateSupabaseError(error, 'تعذر تحديث بيانات المنتج.'));
        recordActivity(`تم تحديث المنتج "${name}" في قاعدة البيانات`);
        return mapProductRow(data);
      }

      const { data, error } = await client
        .from('products')
        .insert({
          slug: makeSlugId('prod', name),
          name,
          order_value: name,
          category_slug: category,
          description: desc,
          price_mad: priceMad,
          weight_label: cleanWeight,
          image_path: cleanImage,
          image_alt: name,
          is_available: Boolean(payload.isAvailable),
          is_visible: Boolean(payload.isVisible),
          display_order: 0,
        })
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر إضافة المنتج الجديد.'));
      recordActivity(`تمت إضافة المنتج "${name}" إلى قاعدة البيانات`);
      return mapProductRow(data);
    },

    async duplicateProduct(productId) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const src = local.products.find((p) => p.id === productId);
        if (!src) throw new Error('تعذر العثور على المنتج المراد نسخه.');
        const copyName = `نسخة من ${src.name}`;
        const copy = {
          ...src,
          id: makeSlugId('prod-id', src.slug),
          slug: makeSlugId('copy', src.slug),
          name: copyName,
          order_value: copyName,
          image_alt: copyName,
          featured_in_all: false,
          updated_at: todayIso(),
        };
        local.products.unshift(copy);
        writeLocalStore(local);
        recordActivity(`تم نسخ المنتج "${src.name}"`);
        return mapProductRow(copy);
      }
      const client = assertSupabaseClient();
      const { data: src, error: fetchError } = await client
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();

      if (fetchError || !src) {
        throw new Error(translateSupabaseError(fetchError, 'تعذر العثور على المنتج المراد نسخه.'));
      }

      const copyName = `نسخة من ${src.name}`;
      const { data, error } = await client
        .from('products')
        .insert({
          slug: makeSlugId('copy', src.slug),
          name: copyName,
          order_value: copyName,
          category_slug: src.category_slug,
          description: src.description,
          image_path: src.image_path,
          image_alt: copyName,
          price_mad: src.price_mad,
          previous_price_mad: src.previous_price_mad,
          weight_label: src.weight_label,
          packaging_ref: src.packaging_ref,
          ingredients: src.ingredients,
          availability_status: src.availability_status,
          featured_in_all: false,
          is_sensitive_interest: Boolean(src.is_sensitive_interest),
          is_available: Boolean(src.is_available),
          is_visible: Boolean(src.is_visible),
          display_order: Number(src.display_order ?? 0),
        })
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر نسخ المنتج.'));
      recordActivity(`تم نسخ المنتج "${src.name}"`);
      return mapProductRow(data);
    },

    async deleteProduct(productId) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const idx = local.products.findIndex((p) => p.id === productId);
        if (idx === -1) throw new Error('تعذر العثور على المنتج.');
        const [removed] = local.products.splice(idx, 1);
        local.pack_items = (local.pack_items || []).filter((pi) => pi.product_id !== productId);
        writeLocalStore(local);
        recordActivity(`تم حذف المنتج "${removed.name}"`);
        return mapProductRow(removed);
      }
      const client = assertSupabaseClient();
      const { data, error } = await client
        .from('products')
        .delete()
        .eq('id', productId)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر حذف المنتج.'));
      recordActivity(`تم حذف المنتج "${data.name}"`);
      return mapProductRow(data);
    },

    async toggleProductVisibility(productId, currentValue) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const item = local.products.find((p) => p.id === productId);
        if (!item) throw new Error('تعذر العثور على المنتج.');
        item.is_visible = !currentValue;
        item.updated_at = todayIso();
        writeLocalStore(local);
        recordActivity(`${item.is_visible ? 'إظهار' : 'إخفاء'} المنتج "${item.name}"`);
        return mapProductRow(item);
      }
      const client = assertSupabaseClient();
      const nextValue = !currentValue;
      const { data, error } = await client
        .from('products')
        .update({ is_visible: nextValue })
        .eq('id', productId)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر تحديث ظهور المنتج.'));
      recordActivity(`${data.is_visible ? 'إظهار' : 'إخفاء'} المنتج "${data.name}"`);
      return mapProductRow(data);
    },

    async toggleProductAvailability(productId, currentValue) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const item = local.products.find((p) => p.id === productId);
        if (!item) throw new Error('تعذر العثور على المنتج.');
        item.is_available = !currentValue;
        item.updated_at = todayIso();
        writeLocalStore(local);
        recordActivity(`تحديث توفر "${item.name}" إلى ${item.is_available ? 'متوفر' : 'غير متوفر'}`);
        return mapProductRow(item);
      }
      const client = assertSupabaseClient();
      const nextValue = !currentValue;
      const { data, error } = await client
        .from('products')
        .update({ is_available: nextValue })
        .eq('id', productId)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر تحديث توفر المنتج.'));
      recordActivity(`تحديث توفر "${data.name}" إلى ${data.is_available ? 'متوفر' : 'غير متوفر'}`);
      return mapProductRow(data);
    },

    /* ---------------- Categories CRUD ---------------- */
    async saveCategory(payload) {
      const name = String(payload.name || '').trim();
      const description = String(payload.description || '').trim() || null;
      if (!name) throw new Error('يرجى إدخال اسم التصنيف.');

      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const now = todayIso();
        if (payload.id) {
          const cat = local.categories.find((c) => c.id === payload.id);
          if (!cat) throw new Error('تعذر العثور على التصنيف.');
          cat.name = name;
          cat.description = description;
          cat.is_visible = Boolean(payload.isVisible);
          cat.updated_at = now;
          writeLocalStore(local);
          recordActivity(`تم تعديل التصنيف "${name}"`);
          return mapCategoryRow(cat);
        }
        const maxOrder = local.categories.reduce((m, c) => Math.max(m, Number(c.sort_order || 0)), 0);
        const created = {
          id: makeSlugId('cat-id', name),
          slug: makeSlugId('cat', name),
          name,
          description,
          is_visible: Boolean(payload.isVisible),
          sort_order: maxOrder + 1,
          updated_at: now,
        };
        local.categories.push(created);
        writeLocalStore(local);
        recordActivity(`تمت إضافة تصنيف "${name}"`);
        return mapCategoryRow(created);
      }

      const client = assertSupabaseClient();

      if (payload.id) {
        const { data, error } = await client
          .from('categories')
          .update({
            name,
            description,
            is_visible: Boolean(payload.isVisible),
          })
          .eq('id', payload.id)
          .select('*')
          .single();

        if (error) throw new Error(translateSupabaseError(error, 'تعذر تعديل التصنيف.'));
        recordActivity(`تم تعديل التصنيف "${name}"`);
        return mapCategoryRow(data);
      }

      const { data: existingCats } = await client
        .from('categories')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1);

      const nextSortOrder = ((existingCats && existingCats[0]?.sort_order) || 0) + 1;

      const { data, error } = await client
        .from('categories')
        .insert({
          slug: makeSlugId('cat', name),
          name,
          description,
          is_visible: Boolean(payload.isVisible),
          sort_order: nextSortOrder,
        })
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر إضافة التصنيف.'));
      recordActivity(`تمت إضافة تصنيف "${name}"`);
      return mapCategoryRow(data);
    },

    async toggleCategoryVisibility(categoryId, currentValue) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const cat = local.categories.find((c) => c.id === categoryId);
        if (!cat) throw new Error('تعذر العثور على التصنيف.');
        cat.is_visible = !currentValue;
        cat.updated_at = todayIso();
        writeLocalStore(local);
        recordActivity(`${cat.is_visible ? 'إظهار' : 'إخفاء'} تصنيف "${cat.name}"`);
        return mapCategoryRow(cat);
      }
      const client = assertSupabaseClient();
      const { data, error } = await client
        .from('categories')
        .update({ is_visible: !currentValue })
        .eq('id', categoryId)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر تحديث ظهور التصنيف.'));
      recordActivity(`${data.is_visible ? 'إظهار' : 'إخفاء'} تصنيف "${data.name}"`);
      return mapCategoryRow(data);
    },

    async deleteCategory(categoryId) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const cat = local.categories.find((c) => c.id === categoryId);
        if (!cat) throw new Error('تعذر العثور على التصنيف.');
        const hasProducts = local.products.some((p) => p.category_slug === cat.slug);
        if (hasProducts) {
          throw new Error('لا يمكن حذف هذا التصنيف لأنه يحتوي على منتجات حالية. يرجى نقل المنتجات أو حذفها أولاً.');
        }
        local.categories = local.categories.filter((c) => c.id !== categoryId);
        writeLocalStore(local);
        recordActivity(`تم حذف التصنيف "${cat.name}"`);
        return mapCategoryRow(cat);
      }
      const client = assertSupabaseClient();
      const { data, error } = await client
        .from('categories')
        .delete()
        .eq('id', categoryId)
        .select('*')
        .single();

      if (error) {
        if (String(error.code) === '23503') {
          throw new Error('لا يمكن حذف هذا التصنيف لأنه يحتوي على منتجات حالية. يرجى نقل المنتجات أو حذفها أولاً.');
        }
        throw new Error(translateSupabaseError(error, 'تعذر حذف التصنيف.'));
      }
      recordActivity(`تم حذف التصنيف "${data.name}"`);
      return mapCategoryRow(data);
    },

    /* ---------------- Packs & Pack Items CRUD ---------------- */
    async savePack(payload) {
      const name = String(payload.name || '').trim();
      const productIds = Array.from(
        new Set((Array.isArray(payload.productIds) ? payload.productIds : []).filter(Boolean))
      );
      const note = String(payload.note || '').trim() || 'باقة مقترحة — تواصل معنا لتأكيد التوفر والثمن';
      if (!name) throw new Error('يرجى إدخال اسم الباقة.');
      if (productIds.length < 2) throw new Error('يرجى اختيار منتجين على الأقل ضمن الباقة.');

      const priceMad =
        payload.priceOnRequest || payload.priceMad === '' || payload.priceMad === null || payload.priceMad === undefined
          ? null
          : Number(payload.priceMad);

      if (priceMad !== null && (Number.isNaN(priceMad) || priceMad < 0)) {
        throw new Error('يرجى إدخال سعر صحيح للباقة أو اختيار السعر عند الطلب.');
      }

      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const now = todayIso();
        if (payload.id) {
          const pack = local.packs.find((pk) => pk.id === payload.id);
          if (!pack) throw new Error('تعذر العثور على الباقة.');
          pack.name = name;
          pack.note = note;
          pack.price_mad = priceMad;
          pack.is_available = Boolean(payload.isAvailable);
          pack.is_visible = Boolean(payload.isVisible);
          pack.updated_at = now;
          local.pack_items = (local.pack_items || []).filter((pi) => pi.pack_id !== payload.id);
          productIds.forEach((pid, idx) => {
            local.pack_items.push({
              id: makeSlugId('pi', String(idx + 1)),
              pack_id: payload.id,
              product_id: pid,
              sort_order: idx + 1,
            });
          });
          writeLocalStore(local);
          recordActivity(`تم تعديل الباقة "${name}"`);
          return mapPackRow(pack, productIds);
        }
        const createdPack = {
          id: makeSlugId('pack-id', name),
          slug: makeSlugId('pack', name),
          name,
          note,
          price_mad: priceMad,
          is_available: Boolean(payload.isAvailable),
          is_visible: Boolean(payload.isVisible),
          display_order: 0,
          updated_at: now,
        };
        local.packs.unshift(createdPack);
        productIds.forEach((pid, idx) => {
          local.pack_items.push({
            id: makeSlugId('pi', String(idx + 1)),
            pack_id: createdPack.id,
            product_id: pid,
            sort_order: idx + 1,
          });
        });
        writeLocalStore(local);
        recordActivity(`تمت إضافة باقة جديدة "${name}"`);
        return mapPackRow(createdPack, productIds);
      }

      const client = assertSupabaseClient();

      if (payload.id) {
        const { data: updatedPack, error: packError } = await client
          .from('packs')
          .update({
            name,
            note,
            price_mad: priceMad,
            is_available: Boolean(payload.isAvailable),
            is_visible: Boolean(payload.isVisible),
          })
          .eq('id', payload.id)
          .select('*')
          .single();

        if (packError) throw new Error(translateSupabaseError(packError, 'تعذر تعديل الباقة.'));

        const { error: delError } = await client.from('pack_items').delete().eq('pack_id', payload.id);
        if (delError) throw new Error(translateSupabaseError(delError, 'تعذر تحديث مكونات الباقة.'));

        const itemsRows = productIds.map((pid, idx) => ({
          pack_id: payload.id,
          product_id: pid,
          sort_order: idx + 1,
        }));
        const { error: insError } = await client.from('pack_items').insert(itemsRows);
        if (insError) throw new Error(translateSupabaseError(insError, 'تعذر حفظ منتجات الباقة.'));

        recordActivity(`تم تعديل الباقة "${name}"`);
        return mapPackRow(updatedPack, productIds);
      }

      const { data: createdPack, error: createError } = await client
        .from('packs')
        .insert({
          slug: makeSlugId('pack', name),
          name,
          note,
          price_mad: priceMad,
          is_available: Boolean(payload.isAvailable),
          is_visible: Boolean(payload.isVisible),
          display_order: 0,
        })
        .select('*')
        .single();

      if (createError) throw new Error(translateSupabaseError(createError, 'تعذر إنشاء الباقة الجديدة.'));

      const itemsRows = productIds.map((pid, idx) => ({
        pack_id: createdPack.id,
        product_id: pid,
        sort_order: idx + 1,
      }));
      const { error: itemsError } = await client.from('pack_items').insert(itemsRows);
      if (itemsError) {
        await client.from('packs').delete().eq('id', createdPack.id);
        throw new Error(translateSupabaseError(itemsError, 'تعذر ربط منتجات الباقة الجديدة.'));
      }

      recordActivity(`تمت إضافة باقة جديدة "${name}"`);
      return mapPackRow(createdPack, productIds);
    },

    async togglePackVisibility(packId, currentValue) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const pack = local.packs.find((pk) => pk.id === packId);
        if (!pack) throw new Error('تعذر العثور على الباقة.');
        pack.is_visible = !currentValue;
        pack.updated_at = todayIso();
        writeLocalStore(local);
        recordActivity(`${pack.is_visible ? 'إظهار' : 'إخفاء'} الباقة "${pack.name}"`);
        return mapPackRow(pack);
      }
      const client = assertSupabaseClient();
      const { data, error } = await client
        .from('packs')
        .update({ is_visible: !currentValue })
        .eq('id', packId)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر تحديث ظهور الباقة.'));
      recordActivity(`${data.is_visible ? 'إظهار' : 'إخفاء'} الباقة "${data.name}"`);
      return mapPackRow(data);
    },

    async deletePack(packId) {
      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        const idx = local.packs.findIndex((pk) => pk.id === packId);
        if (idx === -1) throw new Error('تعذر العثور على الباقة.');
        const [removed] = local.packs.splice(idx, 1);
        local.pack_items = (local.pack_items || []).filter((pi) => pi.pack_id !== packId);
        writeLocalStore(local);
        recordActivity(`تم حذف الباقة "${removed.name}"`);
        return mapPackRow(removed);
      }
      const client = assertSupabaseClient();
      const { data, error } = await client
        .from('packs')
        .delete()
        .eq('id', packId)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر حذف الباقة.'));
      recordActivity(`تم حذف الباقة "${data.name}"`);
      return mapPackRow(data);
    },

    /* ---------------- Store Settings Update ---------------- */
    async saveSettings(nextSettings) {
      const whatsapp = String(nextSettings.whatsappNumber || '').replace(/\D+/g, '');
      const phone = String(nextSettings.displayPhone || '').trim();
      const storeNameAr = String(nextSettings.storeNameAr || '').trim();
      const storeNameEn = String(nextSettings.storeNameEn || '').trim();

      if (!storeNameAr || !storeNameEn) {
        throw new Error('يرجى إدخال اسم المتجر بالعربية والعلامة التجارية.');
      }
      if (!whatsapp || whatsapp.length < 9) {
        throw new Error('يرجى إدخال رقم واتساب صحيح (مثال: 212666634676).');
      }
      if (!phone || phone.length < 9) {
        throw new Error('يرجى إدخال رقم الهاتف للعرض.');
      }

      if (!isSupabaseConfigured) {
        const local = readLocalStore();
        local.store_settings = {
          ...local.store_settings,
          id: 1,
          store_name_ar: storeNameAr,
          store_name_en: storeNameEn,
          whatsapp_number: whatsapp,
          display_phone: phone,
          working_hours: String(nextSettings.workingHours || '').trim() || null,
          city: String(nextSettings.city || '').trim() || null,
          instagram_url: String(nextSettings.instagramUrl || '').trim() || null,
          facebook_url: String(nextSettings.facebookUrl || '').trim() || null,
          tiktok_url: String(nextSettings.tiktokUrl || '').trim() || null,
          updated_at: todayIso(),
        };
        writeLocalStore(local);
        recordActivity('تم تحديث إعدادات المتجر محلياً');
        return mapSettingsRow(local.store_settings);
      }

      const client = assertSupabaseClient();
      const { data, error } = await client
        .from('store_settings')
        .update({
          store_name_ar: storeNameAr,
          store_name_en: storeNameEn,
          whatsapp_number: whatsapp,
          display_phone: phone,
          working_hours: String(nextSettings.workingHours || '').trim() || null,
          city: String(nextSettings.city || '').trim() || null,
          instagram_url: String(nextSettings.instagramUrl || '').trim() || null,
          facebook_url: String(nextSettings.facebookUrl || '').trim() || null,
          tiktok_url: String(nextSettings.tiktokUrl || '').trim() || null,
        })
        .eq('id', 1)
        .select('*')
        .single();

      if (error) throw new Error(translateSupabaseError(error, 'تعذر حفظ إعدادات المتجر.'));
      recordActivity('تم تحديث إعدادات المتجر والواتساب في Supabase');
      return mapSettingsRow(data);
    },

    /* ---------------- Supabase Storage Upload (product-images) ---------------- */
    async uploadProductImage(file) {
      if (!file) throw new Error('لم يتم اختيار أي ملف.');
      const mimeMap = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };
      const ext = mimeMap[file.type];
      if (!ext) {
        throw new Error('يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP فقط.');
      }
      const maxBytes = 5 * 1024 * 1024;
      if (file.size > maxBytes) {
        throw new Error('حجم الصورة يتجاوز الحد الأقصى المسموح به (5 ميغابايت).');
      }

      if (!isSupabaseConfigured) {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة محلياً.'));
          reader.readAsDataURL(file);
        });
        recordActivity('تم تحميل صورة منتج محلياً');
        return dataUrl;
      }

      const normalizedMime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
      const randomPart = Math.random().toString(36).slice(2, 8);
      const storagePath = `products/${Date.now()}-${randomPart}.${ext}`;

      const client = assertSupabaseClient();
      const { error: uploadError } = await client.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: normalizedMime,
        });

      if (uploadError) {
        throw new Error(translateSupabaseError(uploadError, 'تعذر رفع الصورة إلى Supabase Storage.'));
      }

      const { data: publicUrlData } = client.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .getPublicUrl(storagePath);

      if (!publicUrlData?.publicUrl) {
        throw new Error('تم رفع الصورة ولكن تعذر الحصول على الرابط العام.');
      }

      recordActivity('تم رفع صورة منتج جديدة إلى مخزن Supabase');
      return publicUrlData.publicUrl;
    },
  };
}
