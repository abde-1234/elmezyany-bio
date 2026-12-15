/* =========================================================
   ELMEZYANY BIO | المزياني بيو — Admin Dashboard Controller
   Arabic RTL · Local Demo State · Supabase-Ready Adapter
   ========================================================= */

import {
  createIcons,
  Home,
  Package,
  Layers,
  Gift,
  Settings,
  ExternalLink,
  LogOut,
  LogIn,
  Plus,
  PlusCircle,
  Search,
  Pencil,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Check,
  X,
  Menu,
  Bell,
  User,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Database,
  ShieldCheck,
  Lock,
  ImagePlus,
  ImageOff,
  RotateCcw,
  AlertCircle,
} from 'lucide';

import { createAdminRepository, STORE_IMAGE_LIBRARY } from './supabase-adapter.js';

const LUCIDE_ICON_MAP = {
  Home,
  Package,
  Layers,
  Gift,
  Settings,
  ExternalLink,
  LogOut,
  LogIn,
  Plus,
  PlusCircle,
  Search,
  Pencil,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Check,
  X,
  Menu,
  Bell,
  User,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Database,
  ShieldCheck,
  Lock,
  ImagePlus,
  ImageOff,
  RotateCcw,
  AlertCircle,
};

const repo = createAdminRepository();

let currentAdmin = null;
let snapshot = {
  products: [],
  categories: [],
  packs: [],
  settings: {},
  activityLog: [],
};

let activeView = 'dashboard';
let filterState = {
  query: '',
  category: 'all',
  status: 'all',
};
let pendingConfirmAction = null;
let currentProductImage = STORE_IMAGE_LIBRARY[0].url;
let isUploadingProductImage = false;

/* ---------------- DOM References ---------------- */
const adminShell = document.getElementById('admin-shell');
const sidebar = document.getElementById('admin-sidebar');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const mobileMenuOpenBtn = document.getElementById('mobile-menu-open-btn');
const sidebarCloseBtn = document.getElementById('sidebar-close-btn');

const topbarTitle = document.getElementById('topbar-title');
const topbarSubtitle = document.getElementById('topbar-subtitle');

const desktopActivityBtn = document.getElementById('desktop-activity-btn');
const mobileActivityBtn = document.getElementById('mobile-activity-btn');
const activityPopover = document.getElementById('activity-popover');
const activityCloseBtn = document.getElementById('activity-close-btn');
const activityList = document.getElementById('activity-list');
const desktopActivityCount = document.getElementById('desktop-activity-count');
const mobileActivityCount = document.getElementById('mobile-activity-count');

const kpiProductsCount = document.getElementById('kpi-products-count');
const kpiProductsVisible = document.getElementById('kpi-products-visible');
const kpiCategoriesCount = document.getElementById('kpi-categories-count');
const kpiCategoriesVisible = document.getElementById('kpi-categories-visible');
const kpiPacksCount = document.getElementById('kpi-packs-count');
const kpiPacksVisible = document.getElementById('kpi-packs-visible');
const dashboardProductsBadge = document.getElementById('dashboard-products-badge');
const productsSummaryLine = document.getElementById('products-summary-line');

const dashboardSearchInput = document.getElementById('dashboard-search-input');
const dashboardCategoryFilter = document.getElementById('dashboard-category-filter');
const dashboardStatusFilter = document.getElementById('dashboard-status-filter');
const dashboardProductsContainer = document.getElementById('dashboard-products-container');

const productsSearchInput = document.getElementById('products-search-input');
const productsCategoryFilter = document.getElementById('products-category-filter');
const productsStatusFilter = document.getElementById('products-status-filter');
const productsFullContainer = document.getElementById('products-full-container');

const categoriesGrid = document.getElementById('categories-grid');
const packsAdminGrid = document.getElementById('packs-admin-grid');

/* Product Modal Elements */
const productModal = document.getElementById('product-modal');
const productModalTitle = document.getElementById('product-modal-title');
const productForm = document.getElementById('product-form');
const prodIdInput = document.getElementById('prod-id');
const prodNameInput = document.getElementById('prod-name');
const prodCategorySelect = document.getElementById('prod-category');
const prodPriceInput = document.getElementById('prod-price');
const prodPriceOnRequestInput = document.getElementById('prod-price-on-request');
const prodWeightInput = document.getElementById('prod-weight');
const prodDescInput = document.getElementById('prod-desc');
const prodAvailableInput = document.getElementById('prod-available');
const prodVisibleInput = document.getElementById('prod-visible');
const prodImageFileInput = document.getElementById('prod-image-file');
const prodImagePreview = document.getElementById('prod-image-preview');
const prodPreviewFallback = document.getElementById('prod-preview-fallback');
const prodLibrarySelect = document.getElementById('prod-library-select');
const prodUploadLabel = document.getElementById('prod-upload-label');
const prodUploadBtnText = document.getElementById('prod-upload-btn-text');
const productFormSubmit = document.getElementById('product-form-submit');
const productFormError = document.getElementById('product-form-error');

/* Category Modal Elements */
const categoryModal = document.getElementById('category-modal');
const categoryModalTitle = document.getElementById('category-modal-title');
const categoryForm = document.getElementById('category-form');
const catIdInput = document.getElementById('cat-id');
const catNameInput = document.getElementById('cat-name');
const catDescInput = document.getElementById('cat-desc');
const catVisibleInput = document.getElementById('cat-visible');
const categoryFormError = document.getElementById('category-form-error');

/* Pack Modal Elements */
const packModal = document.getElementById('pack-modal');
const packModalTitle = document.getElementById('pack-modal-title');
const packForm = document.getElementById('pack-form');
const packIdInput = document.getElementById('pack-id');
const packNameInput = document.getElementById('pack-name');
const packPriceInput = document.getElementById('pack-price');
const packPriceOnRequestInput = document.getElementById('pack-price-on-request');
const packNoteInput = document.getElementById('pack-note');
const packProductsChecklist = document.getElementById('pack-products-checklist');
const packAvailableInput = document.getElementById('pack-available');
const packVisibleInput = document.getElementById('pack-visible');
const packFormError = document.getElementById('pack-form-error');

/* Confirm & Auth Gate */
const confirmModal = document.getElementById('confirm-modal');
const confirmModalTitle = document.getElementById('confirm-modal-title');
const confirmModalMessage = document.getElementById('confirm-modal-message');
const confirmModalAccept = document.getElementById('confirm-modal-accept');

const authGate = document.getElementById('auth-gate');
const authCheckingBox = document.getElementById('auth-checking-box');
const authLoginForm = document.getElementById('auth-login-form');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const authErrorBox = document.getElementById('auth-error');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const logoutBtn = document.getElementById('logout-btn');
const adminProfileRole = document.getElementById('admin-profile-role');
const adminProfileEmail = document.getElementById('admin-profile-email');

/* Settings Form */
const settingsForm = document.getElementById('settings-form');
const setStoreAr = document.getElementById('set-store-ar');
const setStoreEn = document.getElementById('set-store-en');
const setWhatsapp = document.getElementById('set-whatsapp');
const setPhone = document.getElementById('set-phone');
const setHours = document.getElementById('set-hours');
const setCity = document.getElementById('set-city');
const setIg = document.getElementById('set-ig');
const setFb = document.getElementById('set-fb');
const setTt = document.getElementById('set-tt');
const settingsSaveBtn = document.getElementById('settings-save-btn');
const refreshCloudDataBtn = document.getElementById('refresh-cloud-data-btn');

const toastStack = document.getElementById('toast-stack');

/* ---------------- Utility Helpers ---------------- */
function refreshLucideIcons() {
  createIcons({ icons: LUCIDE_ICON_MAP });
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeArabic(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

function showToast(message, isError = false) {
  if (!toastStack) return;
  const item = document.createElement('div');
  item.className = `toast-item${isError ? ' toast-error' : ''}`;
  item.innerHTML = `
    <i data-lucide="${isError ? 'alert-circle' : 'check-circle-2'}"></i>
    <span>${escapeHtml(message)}</span>
  `;
  toastStack.appendChild(item);
  refreshLucideIcons();
  setTimeout(() => {
    item.remove();
  }, 3000);
}

function getCategoryName(slug) {
  const found = snapshot.categories.find((c) => c.slug === slug);
  return found ? found.name : slug || 'غير مصنف';
}

function formatPriceLabel(priceMad) {
  if (typeof priceMad === 'number' && !Number.isNaN(priceMad)) {
    return `${priceMad} MAD`;
  }
  return 'حسب الطلب';
}

/* ---------------- Sidebar & View Switching ---------------- */
const VIEW_HEADER_COPY = {
  dashboard: {
    title: 'مرحباً بك في لوحة التحكم',
    subtitle: 'إدارة منتجات ومتجر ELMEZYANY BIO · متصل بقاعدة البيانات السحابية',
  },
  products: {
    title: 'إدارة المنتجات',
    subtitle: 'إضافة وتعديل ونسخ وإخفاء منتجات المتجر',
  },
  categories: {
    title: 'إدارة التصنيفات',
    subtitle: 'تنظيم أقسام المتجر والتحكم في ظهورها',
  },
  packs: {
    title: 'إدارة الباقات والعروض',
    subtitle: 'إنشاء الباقات المجمعة وتحديد مكوناتها',
  },
  settings: {
    title: 'الإعدادات وبنية الأمان',
    subtitle: 'بيانات المتجر وحالة الربط الفعلي مع Supabase',
  },
};

function openMobileDrawer() {
  if (!sidebar || !sidebarBackdrop) return;
  sidebar.classList.add('is-open');
  sidebarBackdrop.hidden = false;
  if (mobileMenuOpenBtn) mobileMenuOpenBtn.setAttribute('aria-expanded', 'true');
}

function closeMobileDrawer() {
  if (!sidebar || !sidebarBackdrop) return;
  sidebar.classList.remove('is-open');
  sidebarBackdrop.hidden = true;
  if (mobileMenuOpenBtn) mobileMenuOpenBtn.setAttribute('aria-expanded', 'false');
}

function switchView(nextView) {
  if (!VIEW_HEADER_COPY[nextView]) return;
  activeView = nextView;

  document.querySelectorAll('.admin-view').forEach((sec) => {
    sec.hidden = sec.getAttribute('data-view') !== nextView;
  });

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    const isMatch = btn.getAttribute('data-nav') === nextView;
    if (btn.classList.contains('nav-item') || btn.classList.contains('bottom-nav-btn')) {
      btn.classList.toggle('is-active', isMatch);
      if (isMatch) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  });

  if (topbarTitle) topbarTitle.textContent = VIEW_HEADER_COPY[nextView].title;
  if (topbarSubtitle) topbarSubtitle.textContent = VIEW_HEADER_COPY[nextView].subtitle;

  closeMobileDrawer();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- Rendering Functions ---------------- */
function getFilteredProducts() {
  const q = normalizeArabic(filterState.query);
  return snapshot.products.filter((prod) => {
    const matchesCat = filterState.category === 'all' || prod.category === filterState.category;
    const catName = getCategoryName(prod.category);
    const haystack = normalizeArabic(`${prod.name} ${prod.desc} ${catName} ${prod.weight || ''}`);
    const matchesQuery = !q || haystack.includes(q);

    let matchesStatus = true;
    if (filterState.status === 'available') matchesStatus = prod.isAvailable;
    else if (filterState.status === 'unavailable') matchesStatus = !prod.isAvailable;
    else if (filterState.status === 'visible') matchesStatus = prod.isVisible;
    else if (filterState.status === 'hidden') matchesStatus = !prod.isVisible;

    return matchesCat && matchesQuery && matchesStatus;
  });
}

function renderCategoryFilterSelects() {
  const optionsHtml = [
    '<option value="all">كل التصنيفات</option>',
    ...snapshot.categories.map(
      (cat) => `<option value="${escapeHtml(cat.slug)}">${escapeHtml(cat.name)}</option>`
    ),
  ].join('');

  [dashboardCategoryFilter, productsCategoryFilter].forEach((sel) => {
    if (!sel) return;
    sel.innerHTML = optionsHtml;
    sel.value = snapshot.categories.some((c) => c.slug === filterState.category) ? filterState.category : 'all';
  });

  if (prodCategorySelect) {
    prodCategorySelect.innerHTML = snapshot.categories
      .map((cat) => `<option value="${escapeHtml(cat.slug)}">${escapeHtml(cat.name)}</option>`)
      .join('');
  }
}

function buildProductsMarkup(items) {
  if (items.length === 0) {
    return `
      <div class="empty-state-box">
        <i data-lucide="package"></i>
        <h3>لا توجد منتجات مطابقة لبحثك</h3>
        <p>يمكنك تعديل شروط البحث أو إضافة منتج جديد للكتالوج.</p>
        <button type="button" class="btn btn-primary" data-action="reset-filters">
          <i data-lucide="rotate-ccw"></i>
          <span>عرض جميع المنتجات</span>
        </button>
      </div>
    `;
  }

  const desktopRows = items
    .map((prod) => {
      const catLabel = getCategoryName(prod.category);
      const priceLabel = formatPriceLabel(prod.priceMad);
      const statusClass = prod.isAvailable ? 'status-is-ok' : 'status-is-warn';
      const statusIcon = prod.isAvailable ? 'check-circle-2' : 'alert-circle';
      const statusText = prod.isAvailable ? 'متوفر' : 'غير متوفر';
      const weightLine = prod.weight ? ` · ${escapeHtml(prod.weight)}` : '';

      return `
        <tr>
          <td>
            <div class="table-prod-cell">
              <div class="prod-thumb">
                <img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" referrerpolicy="no-referrer" />
              </div>
              <div>
                <div class="table-prod-name">${escapeHtml(prod.name)}</div>
                <div class="table-prod-desc">${escapeHtml(prod.desc)}${weightLine}</div>
              </div>
            </div>
          </td>
          <td>${escapeHtml(catLabel)}</td>
          <td class="tabular-nums"><strong>${escapeHtml(priceLabel)}</strong></td>
          <td>
            <button
              type="button"
              class="status-toggle-btn ${statusClass}"
              data-action="toggle-availability"
              data-id="${escapeHtml(prod.id)}"
              title="اضغط لتغيير حالة التوفر"
            >
              <i data-lucide="${statusIcon}"></i>
              <span>${statusText}</span>
            </button>
          </td>
          <td>
            <label class="switch-label" title="إظهار أو إخفاء المنتج في الموقع">
              <input
                type="checkbox"
                class="switch-input"
                data-action="toggle-visibility"
                data-id="${escapeHtml(prod.id)}"
                ${prod.isVisible ? 'checked' : ''}
              />
              <span class="switch-track" aria-hidden="true"></span>
            </label>
          </td>
          <td class="tabular-nums">${escapeHtml(prod.updatedAt || '—')}</td>
          <td>
            <div class="action-btn-group">
              <button
                type="button"
                class="icon-action-btn act-edit"
                data-action="edit-product"
                data-id="${escapeHtml(prod.id)}"
                aria-label="تعديل ${escapeHtml(prod.name)}"
                title="تعديل"
              >
                <i data-lucide="pencil"></i>
              </button>
              <button
                type="button"
                class="icon-action-btn act-dup"
                data-action="duplicate-product"
                data-id="${escapeHtml(prod.id)}"
                aria-label="نسخ ${escapeHtml(prod.name)}"
                title="نسخ المنتج"
              >
                <i data-lucide="copy"></i>
              </button>
              <button
                type="button"
                class="icon-action-btn act-del"
                data-action="delete-product"
                data-id="${escapeHtml(prod.id)}"
                aria-label="حذف ${escapeHtml(prod.name)}"
                title="حذف"
              >
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  const mobileCards = items
    .map((prod) => {
      const catLabel = getCategoryName(prod.category);
      const priceLabel = formatPriceLabel(prod.priceMad);
      const statusClass = prod.isAvailable ? 'status-is-ok' : 'status-is-warn';
      const statusIcon = prod.isAvailable ? 'check-circle-2' : 'alert-circle';
      const statusText = prod.isAvailable ? 'متوفر' : 'غير متوفر';
      const weightTag = prod.weight ? `<span aria-hidden="true">·</span><span>${escapeHtml(prod.weight)}</span>` : '';

      return `
        <article class="m-prod-card">
          <div class="m-prod-top">
            <div class="prod-thumb">
              <img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" referrerpolicy="no-referrer" />
            </div>
            <div class="m-prod-body">
              <h3 class="m-prod-name">${escapeHtml(prod.name)}</h3>
              <div class="m-prod-meta">
                <span class="m-prod-price tabular-nums">${escapeHtml(priceLabel)}</span>
                <span aria-hidden="true">·</span>
                <span>${escapeHtml(catLabel)}</span>
                ${weightTag}
              </div>
            </div>
          </div>

          <div class="m-prod-bottom">
            <div class="m-prod-states">
              <button
                type="button"
                class="status-toggle-btn ${statusClass}"
                data-action="toggle-availability"
                data-id="${escapeHtml(prod.id)}"
              >
                <i data-lucide="${statusIcon}"></i>
                <span>${statusText}</span>
              </button>

              <label class="switch-label">
                <input
                  type="checkbox"
                  class="switch-input"
                  data-action="toggle-visibility"
                  data-id="${escapeHtml(prod.id)}"
                  ${prod.isVisible ? 'checked' : ''}
                />
                <span class="switch-track" aria-hidden="true"></span>
                <span>${prod.isVisible ? 'ظاهر' : 'مخفي'}</span>
              </label>
            </div>

            <div class="m-prod-actions">
              <button
                type="button"
                class="icon-action-btn act-edit"
                data-action="edit-product"
                data-id="${escapeHtml(prod.id)}"
                aria-label="تعديل ${escapeHtml(prod.name)}"
              >
                <i data-lucide="pencil"></i>
              </button>
              <button
                type="button"
                class="icon-action-btn act-dup"
                data-action="duplicate-product"
                data-id="${escapeHtml(prod.id)}"
                aria-label="نسخ ${escapeHtml(prod.name)}"
              >
                <i data-lucide="copy"></i>
              </button>
              <button
                type="button"
                class="icon-action-btn act-del"
                data-action="delete-product"
                data-id="${escapeHtml(prod.id)}"
                aria-label="حذف ${escapeHtml(prod.name)}"
              >
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <div class="mobile-products-list">${mobileCards}</div>
    <div class="desktop-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>المنتج</th>
            <th>التصنيف</th>
            <th>السعر</th>
            <th>الحالة</th>
            <th>الظهور</th>
            <th>تاريخ التحديث</th>
            <th>الإجراءات</th>
          </tr>
        </thead>
        <tbody>${desktopRows}</tbody>
      </table>
    </div>
  `;
}

function renderCategoriesView() {
  if (!categoriesGrid) return;
  if (snapshot.categories.length === 0) {
    categoriesGrid.innerHTML = `
      <div class="empty-state-box">
        <i data-lucide="layers"></i>
        <h3>لا توجد تصنيفات بعد</h3>
        <p>أضف أول تصنيف لتنظيم منتجات المتجر.</p>
      </div>
    `;
    return;
  }

  categoriesGrid.innerHTML = snapshot.categories
    .map((cat) => {
      const count = snapshot.products.filter((p) => p.category === cat.slug).length;
      return `
        <article class="entity-card">
          <div class="entity-card-top">
            <div>
              <h3 class="entity-title">${escapeHtml(cat.name)}</h3>
              <p class="entity-meta">${escapeHtml(cat.description || 'لا يوجد وصف')} · <span class="tabular-nums">${count}</span> منتج</p>
            </div>
            <label class="switch-label">
              <input
                type="checkbox"
                class="switch-input"
                data-action="toggle-category-visibility"
                data-id="${escapeHtml(cat.id)}"
                ${cat.isVisible ? 'checked' : ''}
              />
              <span class="switch-track" aria-hidden="true"></span>
            </label>
          </div>

          <div class="entity-card-foot">
            <span class="status-toggle-btn ${cat.isVisible ? 'status-is-ok' : 'status-is-warn'}">
              <i data-lucide="${cat.isVisible ? 'eye' : 'eye-off'}"></i>
              <span>${cat.isVisible ? 'ظاهر بالموقع' : 'مخفي'}</span>
            </span>
            <div class="action-btn-group">
              <button
                type="button"
                class="icon-action-btn act-edit"
                data-action="edit-category"
                data-id="${escapeHtml(cat.id)}"
                aria-label="تعديل ${escapeHtml(cat.name)}"
              >
                <i data-lucide="pencil"></i>
              </button>
              <button
                type="button"
                class="icon-action-btn act-del"
                data-action="delete-category"
                data-id="${escapeHtml(cat.id)}"
                aria-label="حذف ${escapeHtml(cat.name)}"
              >
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderPacksView() {
  if (!packsAdminGrid) return;
  if (snapshot.packs.length === 0) {
    packsAdminGrid.innerHTML = `
      <div class="empty-state-box">
        <i data-lucide="gift"></i>
        <h3>لا توجد باقات مضافة</h3>
        <p>أنشئ باقات تجمع عدة منتجات لعرضها للزبائن.</p>
      </div>
    `;
    return;
  }

  packsAdminGrid.innerHTML = snapshot.packs
    .map((pack) => {
      const included = (pack.productIds || [])
        .map((id) => snapshot.products.find((p) => p.id === id))
        .filter(Boolean);

      const thumbsHtml = included
        .slice(0, 4)
        .map((p) => `<img src="${escapeHtml(p.image)}" alt="" class="pack-mini-img" referrerpolicy="no-referrer" />`)
        .join('');

      const itemNames = included.map((p) => p.name).join(' · ') || 'منتجات غير محددة';
      const priceLabel = formatPriceLabel(pack.priceMad);

      return `
        <article class="entity-card">
          <div class="entity-card-top">
            <div>
              <h3 class="entity-title">${escapeHtml(pack.name)}</h3>
              <p class="entity-meta tabular-nums">${escapeHtml(priceLabel)} · ${included.length} منتجات</p>
            </div>
            <label class="switch-label">
              <input
                type="checkbox"
                class="switch-input"
                data-action="toggle-pack-visibility"
                data-id="${escapeHtml(pack.id)}"
                ${pack.isVisible ? 'checked' : ''}
              />
              <span class="switch-track" aria-hidden="true"></span>
            </label>
          </div>

          <div class="pack-collage-row">${thumbsHtml}</div>
          <p class="pack-items-text">${escapeHtml(itemNames)}</p>

          <div class="entity-card-foot">
            <span class="status-toggle-btn ${pack.isVisible ? 'status-is-ok' : 'status-is-warn'}">
              <i data-lucide="${pack.isVisible ? 'eye' : 'eye-off'}"></i>
              <span>${pack.isVisible ? 'ظاهرة بالموقع' : 'مخفية'}</span>
            </span>
            <div class="action-btn-group">
              <button
                type="button"
                class="icon-action-btn act-edit"
                data-action="edit-pack"
                data-id="${escapeHtml(pack.id)}"
                aria-label="تعديل ${escapeHtml(pack.name)}"
              >
                <i data-lucide="pencil"></i>
              </button>
              <button
                type="button"
                class="icon-action-btn act-del"
                data-action="delete-pack"
                data-id="${escapeHtml(pack.id)}"
                aria-label="حذف ${escapeHtml(pack.name)}"
              >
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderSettingsForm() {
  const s = snapshot.settings || {};
  if (setStoreAr) setStoreAr.value = s.storeNameAr || '';
  if (setStoreEn) setStoreEn.value = s.storeNameEn || '';
  if (setWhatsapp) setWhatsapp.value = s.whatsappNumber || '';
  if (setPhone) setPhone.value = s.displayPhone || '';
  if (setHours) setHours.value = s.workingHours || '';
  if (setCity) setCity.value = s.city || '';
  if (setIg) setIg.value = s.instagramUrl || '';
  if (setFb) setFb.value = s.facebookUrl || '';
  if (setTt) setTt.value = s.tiktokUrl || '';
}

function renderActivityLog() {
  const logs = snapshot.activityLog || [];
  const countStr = String(logs.length);
  if (desktopActivityCount) desktopActivityCount.textContent = countStr;
  if (mobileActivityCount) mobileActivityCount.textContent = countStr;
  if (activityList) {
    activityList.innerHTML =
      logs.length === 0
        ? '<li><span>لا توجد تغييرات بعد</span></li>'
        : logs
            .map(
              (entry) => `
              <li>
                <span>${escapeHtml(entry.message)}</span>
                <span class="activity-time tabular-nums">${escapeHtml(entry.time)}</span>
              </li>
            `
            )
            .join('');
  }
}

function renderAll() {
  const totalProds = snapshot.products.length;
  const visibleProds = snapshot.products.filter((p) => p.isVisible).length;
  const totalCats = snapshot.categories.length;
  const visibleCats = snapshot.categories.filter((c) => c.isVisible).length;
  const totalPacks = snapshot.packs.length;
  const visiblePacks = snapshot.packs.filter((p) => p.isVisible).length;

  if (kpiProductsCount) kpiProductsCount.textContent = String(totalProds);
  if (kpiProductsVisible) kpiProductsVisible.textContent = `${visibleProds} ظاهر بالموقع`;
  if (kpiCategoriesCount) kpiCategoriesCount.textContent = String(totalCats);
  if (kpiCategoriesVisible) kpiCategoriesVisible.textContent = `${visibleCats} مفعلة`;
  if (kpiPacksCount) kpiPacksCount.textContent = String(totalPacks);
  if (kpiPacksVisible) kpiPacksVisible.textContent = `${visiblePacks} متوفرة`;

  renderCategoryFilterSelects();

  const filtered = getFilteredProducts();
  const tableHtml = buildProductsMarkup(filtered);

  if (dashboardProductsContainer) dashboardProductsContainer.innerHTML = tableHtml;
  if (productsFullContainer) productsFullContainer.innerHTML = tableHtml;
  if (dashboardProductsBadge) dashboardProductsBadge.textContent = `${filtered.length} من ${totalProds}`;
  if (productsSummaryLine) productsSummaryLine.textContent = `عرض ${filtered.length} من أصل ${totalProds} منتجاً`;

  if (dashboardSearchInput && dashboardSearchInput.value !== filterState.query) {
    dashboardSearchInput.value = filterState.query;
  }
  if (productsSearchInput && productsSearchInput.value !== filterState.query) {
    productsSearchInput.value = filterState.query;
  }
  if (dashboardStatusFilter) dashboardStatusFilter.value = filterState.status;
  if (productsStatusFilter) productsStatusFilter.value = filterState.status;

  renderCategoriesView();
  renderPacksView();
  renderActivityLog();
  refreshLucideIcons();
}

async function reloadAndRender() {
  snapshot = await repo.getSnapshot();
  renderAll();
  renderSettingsForm();
}

/* ---------------- Product Modal & Form Handlers ---------------- */
function populateLibrarySelect(selectedUrl) {
  if (!prodLibrarySelect) return;
  const matchingPreset = STORE_IMAGE_LIBRARY.some((item) => item.url === selectedUrl);
  prodLibrarySelect.innerHTML = [
    ...STORE_IMAGE_LIBRARY.map(
      (item) => `<option value="${escapeHtml(item.url)}">${escapeHtml(item.label)}</option>`
    ),
    !matchingPreset && selectedUrl ? `<option value="${escapeHtml(selectedUrl)}">صورة مرفوعة مخصصة</option>` : '',
  ].join('');
  prodLibrarySelect.value = selectedUrl || STORE_IMAGE_LIBRARY[0].url;
}

function updateImagePreview(url) {
  currentProductImage = url || STORE_IMAGE_LIBRARY[0].url;
  if (prodPreviewFallback) prodPreviewFallback.hidden = true;
  if (prodImagePreview) {
    prodImagePreview.hidden = false;
    prodImagePreview.src = currentProductImage;
  }
}

if (prodImagePreview) {
  prodImagePreview.addEventListener('error', () => {
    prodImagePreview.hidden = true;
    if (prodPreviewFallback) prodPreviewFallback.hidden = false;
  });
}

function openProductModal(productId = null) {
  if (!productModal || !productForm) return;
  if (productFormError) productFormError.hidden = true;
  renderCategoryFilterSelects();

  const existing = productId ? snapshot.products.find((p) => p.id === productId) : null;

  if (productModalTitle) {
    productModalTitle.textContent = existing ? `تعديل المنتج: ${existing.name}` : 'إضافة منتج جديد';
  }

  prodIdInput.value = existing ? existing.id : '';
  prodNameInput.value = existing ? existing.name : '';
  prodCategorySelect.value =
    existing && snapshot.categories.some((c) => c.slug === existing.category)
      ? existing.category
      : snapshot.categories[0]?.slug || '';
  prodDescInput.value = existing ? existing.desc : '';
  prodWeightInput.value = existing ? existing.weight || '' : '';

  const isPriceOnRequest = !existing || existing.priceMad === null || existing.priceMad === undefined;
  prodPriceOnRequestInput.checked = isPriceOnRequest;
  prodPriceInput.disabled = isPriceOnRequest;
  prodPriceInput.value = isPriceOnRequest ? '' : String(existing.priceMad);

  prodAvailableInput.checked = existing ? Boolean(existing.isAvailable) : true;
  prodVisibleInput.checked = existing ? Boolean(existing.isVisible) : true;

  const imgUrl = existing ? existing.image : STORE_IMAGE_LIBRARY[0].url;
  updateImagePreview(imgUrl);
  populateLibrarySelect(imgUrl);
  if (prodImageFileInput) prodImageFileInput.value = '';

  productModal.hidden = false;
  setTimeout(() => prodNameInput.focus(), 40);
}

function closeProductModal() {
  if (productModal) productModal.hidden = true;
}

if (prodPriceOnRequestInput && prodPriceInput) {
  prodPriceOnRequestInput.addEventListener('change', () => {
    prodPriceInput.disabled = prodPriceOnRequestInput.checked;
    if (prodPriceOnRequestInput.checked) prodPriceInput.value = '';
  });
}

if (prodLibrarySelect) {
  prodLibrarySelect.addEventListener('change', () => {
    updateImagePreview(prodLibrarySelect.value);
  });
}

if (prodImageFileInput) {
  prodImageFileInput.addEventListener('change', async () => {
    const file = prodImageFileInput.files && prodImageFileInput.files[0];
    if (!file) return;
    if (productFormError) productFormError.hidden = true;
    isUploadingProductImage = true;
    if (prodUploadLabel) prodUploadLabel.classList.add('is-uploading');
    if (prodUploadBtnText) prodUploadBtnText.textContent = 'جاري رفع الصورة إلى Supabase...';
    if (productFormSubmit) productFormSubmit.disabled = true;

    try {
      const publicUrl = await repo.uploadProductImage(file);
      updateImagePreview(publicUrl);
      populateLibrarySelect(publicUrl);
      showToast('تم رفع الصورة إلى Supabase Storage بنجاح');
    } catch (err) {
      if (productFormError) {
        productFormError.textContent = err.message || 'تعذر رفع الصورة.';
        productFormError.hidden = false;
      }
      showToast(err.message || 'تعذر رفع الصورة', true);
    } finally {
      isUploadingProductImage = false;
      if (prodUploadLabel) prodUploadLabel.classList.remove('is-uploading');
      if (prodUploadBtnText) prodUploadBtnText.textContent = 'رفع صورة إلى Supabase';
      if (productFormSubmit) productFormSubmit.disabled = false;
      prodImageFileInput.value = '';
    }
  });
}

if (productForm) {
  productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isUploadingProductImage) return;
    if (productFormError) productFormError.hidden = true;
    if (productFormSubmit) productFormSubmit.disabled = true;

    try {
      const isEditing = Boolean(prodIdInput.value);
      const saved = await repo.saveProduct({
        id: prodIdInput.value || null,
        name: prodNameInput.value,
        category: prodCategorySelect.value,
        desc: prodDescInput.value,
        priceMad: prodPriceInput.value,
        priceOnRequest: prodPriceOnRequestInput.checked,
        weight: prodWeightInput.value,
        image: currentProductImage,
        isAvailable: prodAvailableInput.checked,
        isVisible: prodVisibleInput.checked,
      });

      closeProductModal();
      await reloadAndRender();
      showToast(isEditing ? `تم تحديث "${saved.name}" بنجاح` : `تمت إضافة "${saved.name}" بنجاح`);
    } catch (err) {
      if (productFormError) {
        productFormError.textContent = err.message || 'يرجى التحقق من بيانات المنتج.';
        productFormError.hidden = false;
      }
    } finally {
      if (productFormSubmit) productFormSubmit.disabled = false;
    }
  });
}

/* ---------------- Category Modal Handlers ---------------- */
function openCategoryModal(categoryId = null) {
  if (!categoryModal || !categoryForm) return;
  if (categoryFormError) categoryFormError.hidden = true;
  const existing = categoryId ? snapshot.categories.find((c) => c.id === categoryId) : null;

  if (categoryModalTitle) {
    categoryModalTitle.textContent = existing ? `تعديل التصنيف: ${existing.name}` : 'إضافة تصنيف جديد';
  }
  catIdInput.value = existing ? existing.id : '';
  catNameInput.value = existing ? existing.name : '';
  catDescInput.value = existing ? existing.description || '' : '';
  catVisibleInput.checked = existing ? Boolean(existing.isVisible) : true;

  categoryModal.hidden = false;
  setTimeout(() => catNameInput.focus(), 40);
}

function closeCategoryModal() {
  if (categoryModal) categoryModal.hidden = true;
}

if (categoryForm) {
  categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (categoryFormError) categoryFormError.hidden = true;
    const submitBtn = categoryForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const saved = await repo.saveCategory({
        id: catIdInput.value || null,
        name: catNameInput.value,
        description: catDescInput.value,
        isVisible: catVisibleInput.checked,
      });
      closeCategoryModal();
      await reloadAndRender();
      showToast(`تم حفظ التصنيف "${saved.name}"`);
    } catch (err) {
      if (categoryFormError) {
        categoryFormError.textContent = err.message || 'يرجى إدخال اسم التصنيف.';
        categoryFormError.hidden = false;
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* ---------------- Pack Modal Handlers ---------------- */
function openPackModal(packId = null) {
  if (!packModal || !packForm) return;
  if (packFormError) packFormError.hidden = true;
  const existing = packId ? snapshot.packs.find((p) => p.id === packId) : null;

  if (packModalTitle) {
    packModalTitle.textContent = existing ? `تعديل الباقة: ${existing.name}` : 'إضافة باقة جديدة';
  }
  packIdInput.value = existing ? existing.id : '';
  packNameInput.value = existing ? existing.name : '';
  packNoteInput.value = existing ? existing.note || '' : '';

  const priceOnReq = !existing || existing.priceMad === null || existing.priceMad === undefined;
  packPriceOnRequestInput.checked = priceOnReq;
  packPriceInput.disabled = priceOnReq;
  packPriceInput.value = priceOnReq ? '' : String(existing.priceMad);

  packAvailableInput.checked = existing ? Boolean(existing.isAvailable) : true;
  packVisibleInput.checked = existing ? Boolean(existing.isVisible) : true;

  const selectedSet = new Set(existing ? existing.productIds || [] : []);
  if (packProductsChecklist) {
    packProductsChecklist.innerHTML = snapshot.products
      .map(
        (prod) => `
        <label class="pack-check-item">
          <input type="checkbox" value="${escapeHtml(prod.id)}" ${selectedSet.has(prod.id) ? 'checked' : ''} />
          <span>${escapeHtml(prod.name)}</span>
        </label>
      `
      )
      .join('');
  }

  packModal.hidden = false;
  setTimeout(() => packNameInput.focus(), 40);
}

function closePackModal() {
  if (packModal) packModal.hidden = true;
}

if (packPriceOnRequestInput && packPriceInput) {
  packPriceOnRequestInput.addEventListener('change', () => {
    packPriceInput.disabled = packPriceOnRequestInput.checked;
    if (packPriceOnRequestInput.checked) packPriceInput.value = '';
  });
}

if (packForm) {
  packForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (packFormError) packFormError.hidden = true;
    const submitBtn = packForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const checkedIds = packProductsChecklist
      ? Array.from(packProductsChecklist.querySelectorAll('input[type="checkbox"]:checked')).map((el) => el.value)
      : [];

    try {
      const saved = await repo.savePack({
        id: packIdInput.value || null,
        name: packNameInput.value,
        productIds: checkedIds,
        note: packNoteInput.value,
        priceMad: packPriceInput.value,
        priceOnRequest: packPriceOnRequestInput.checked,
        isAvailable: packAvailableInput.checked,
        isVisible: packVisibleInput.checked,
      });
      closePackModal();
      await reloadAndRender();
      showToast(`تم حفظ الباقة "${saved.name}"`);
    } catch (err) {
      if (packFormError) {
        packFormError.textContent = err.message || 'تعذر حفظ الباقة.';
        packFormError.hidden = false;
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* ---------------- Confirmation Dialog ---------------- */
function askConfirmation({ title, message, acceptLabel = 'تأكيد الحذف', onAccept }) {
  if (!confirmModal) return;
  if (confirmModalTitle) confirmModalTitle.textContent = title || 'تأكيد الإجراء';
  if (confirmModalMessage) confirmModalMessage.textContent = message || 'هل أنت متأكد؟';
  if (confirmModalAccept) confirmModalAccept.textContent = acceptLabel;
  pendingConfirmAction = onAccept;
  confirmModal.hidden = false;
}

function closeConfirmModal() {
  if (confirmModal) confirmModal.hidden = true;
  pendingConfirmAction = null;
}

if (confirmModalAccept) {
  confirmModalAccept.addEventListener('click', async () => {
    const fn = pendingConfirmAction;
    closeConfirmModal();
    if (typeof fn === 'function') {
      await fn();
    }
  });
}

/* ---------------- Delegated Click & Toggle Handling ---------------- */
document.addEventListener('click', async (e) => {
  const navBtn = e.target.closest('[data-nav], [data-nav-link]');
  if (navBtn) {
    const targetView = navBtn.getAttribute('data-nav') || navBtn.getAttribute('data-nav-link');
    if (targetView) {
      e.preventDefault();
      switchView(targetView);
    }
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.getAttribute('data-action');
  const id = actionEl.getAttribute('data-id');

  try {
    if (action === 'reset-filters') {
      filterState = { query: '', category: 'all', status: 'all' };
      renderAll();
      return;
    }

    if (action === 'edit-product' && id) {
      openProductModal(id);
      return;
    }

    if (action === 'duplicate-product' && id) {
      const copy = await repo.duplicateProduct(id);
      await reloadAndRender();
      showToast(`تم نسخ المنتج: ${copy.name}`);
      return;
    }

    if (action === 'delete-product' && id) {
      const prod = snapshot.products.find((p) => p.id === id);
      askConfirmation({
        title: 'حذف المنتج',
        message: `هل أنت متأكد من حذف المنتج "${prod ? prod.name : ''}" نهائياً من قاعدة البيانات؟`,
        acceptLabel: 'نعم، احذف المنتج',
        onAccept: async () => {
          await repo.deleteProduct(id);
          await reloadAndRender();
          showToast('تم حذف المنتج بنجاح');
        },
      });
      return;
    }

    if (action === 'toggle-availability' && id) {
      const prod = snapshot.products.find((p) => p.id === id);
      const updated = await repo.toggleProductAvailability(id, Boolean(prod?.isAvailable));
      await reloadAndRender();
      showToast(`"${updated.name}": ${updated.isAvailable ? 'متوفر' : 'غير متوفر'}`);
      return;
    }

    if (action === 'edit-category' && id) {
      openCategoryModal(id);
      return;
    }

    if (action === 'delete-category' && id) {
      const cat = snapshot.categories.find((c) => c.id === id);
      const count = snapshot.products.filter((p) => p.category === cat?.slug).length;
      askConfirmation({
        title: 'حذف التصنيف',
        message:
          count > 0
            ? `التصنيف "${cat?.name}" مرتبط حالياً بـ ${count} منتجاً. يجب نقل المنتجات أو حذفها قبل حذف التصنيف.`
            : `هل أنت متأكد من حذف التصنيف "${cat?.name || ''}" نهائياً؟`,
        acceptLabel: 'نعم، احذف التصنيف',
        onAccept: async () => {
          await repo.deleteCategory(id);
          await reloadAndRender();
          showToast('تم حذف التصنيف');
        },
      });
      return;
    }

    if (action === 'edit-pack' && id) {
      openPackModal(id);
      return;
    }

    if (action === 'delete-pack' && id) {
      const pack = snapshot.packs.find((p) => p.id === id);
      askConfirmation({
        title: 'حذف الباقة',
        message: `هل أنت متأكد من حذف "${pack ? pack.name : ''}" نهائياً؟`,
        acceptLabel: 'نعم، احذف الباقة',
        onAccept: async () => {
          await repo.deletePack(id);
          await reloadAndRender();
          showToast('تم حذف الباقة بنجاح');
        },
      });
    }
  } catch (err) {
    showToast(err.message || 'حدث خطأ أثناء تنفيذ العملية.', true);
  }
});

document.addEventListener('change', async (e) => {
  const input = e.target.closest('input[data-action]');
  if (!input) return;
  const action = input.getAttribute('data-action');
  const id = input.getAttribute('data-id');
  if (!id) return;

  try {
    if (action === 'toggle-visibility') {
      const prod = snapshot.products.find((p) => p.id === id);
      const updated = await repo.toggleProductVisibility(id, Boolean(prod?.isVisible));
      await reloadAndRender();
      showToast(updated.isVisible ? `تم إظهار "${updated.name}" في الموقع` : `تم إخفاء "${updated.name}" عن الموقع`);
    } else if (action === 'toggle-category-visibility') {
      const cat = snapshot.categories.find((c) => c.id === id);
      const updated = await repo.toggleCategoryVisibility(id, Boolean(cat?.isVisible));
      await reloadAndRender();
      showToast(updated.isVisible ? `تم إظهار تصنيف "${updated.name}"` : `تم إخفاء تصنيف "${updated.name}"`);
    } else if (action === 'toggle-pack-visibility') {
      const pack = snapshot.packs.find((p) => p.id === id);
      const updated = await repo.togglePackVisibility(id, Boolean(pack?.isVisible));
      await reloadAndRender();
      showToast(updated.isVisible ? `تم إظهار "${updated.name}"` : `تم إخفاء "${updated.name}"`);
    }
  } catch (err) {
    input.checked = !input.checked;
    showToast(err.message || 'تعذر تحديث الحالة.', true);
  }
});

/* ---------------- Filter & Search Input Sync ---------------- */
[dashboardSearchInput, productsSearchInput].forEach((inputEl) => {
  if (!inputEl) return;
  inputEl.addEventListener('input', () => {
    filterState.query = inputEl.value;
    renderAll();
  });
});

[dashboardCategoryFilter, productsCategoryFilter].forEach((selectEl) => {
  if (!selectEl) return;
  selectEl.addEventListener('change', () => {
    filterState.category = selectEl.value;
    renderAll();
  });
});

[dashboardStatusFilter, productsStatusFilter].forEach((selectEl) => {
  if (!selectEl) return;
  selectEl.addEventListener('change', () => {
    filterState.status = selectEl.value;
    renderAll();
  });
});

/* ---------------- Drawer, Modals, Settings & Auth Gate Wiring ---------------- */
if (mobileMenuOpenBtn) mobileMenuOpenBtn.addEventListener('click', openMobileDrawer);
if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', closeMobileDrawer);
if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeMobileDrawer);

function toggleActivityPopover() {
  if (!activityPopover) return;
  const willShow = activityPopover.hidden;
  activityPopover.hidden = !willShow;
  if (desktopActivityBtn) desktopActivityBtn.setAttribute('aria-expanded', String(willShow));
  if (mobileActivityBtn) mobileActivityBtn.setAttribute('aria-expanded', String(willShow));
}

if (desktopActivityBtn) desktopActivityBtn.addEventListener('click', toggleActivityPopover);
if (mobileActivityBtn) mobileActivityBtn.addEventListener('click', toggleActivityPopover);
if (activityCloseBtn) {
  activityCloseBtn.addEventListener('click', () => {
    if (activityPopover) activityPopover.hidden = true;
  });
}

document.getElementById('dashboard-add-product-btn')?.addEventListener('click', () => openProductModal(null));
document.getElementById('mobile-add-product-btn')?.addEventListener('click', () => openProductModal(null));
document.getElementById('products-add-btn')?.addEventListener('click', () => openProductModal(null));
document.getElementById('add-category-btn')?.addEventListener('click', () => openCategoryModal(null));
document.getElementById('add-pack-btn')?.addEventListener('click', () => openPackModal(null));

document.getElementById('product-modal-close')?.addEventListener('click', closeProductModal);
document.getElementById('product-form-cancel')?.addEventListener('click', closeProductModal);
document.getElementById('category-modal-close')?.addEventListener('click', closeCategoryModal);
document.getElementById('category-form-cancel')?.addEventListener('click', closeCategoryModal);
document.getElementById('pack-modal-close')?.addEventListener('click', closePackModal);
document.getElementById('pack-form-cancel')?.addEventListener('click', closePackModal);
document.getElementById('confirm-modal-close')?.addEventListener('click', closeConfirmModal);
document.getElementById('confirm-modal-cancel')?.addEventListener('click', closeConfirmModal);

[productModal, categoryModal, packModal, confirmModal].forEach((backdropEl) => {
  if (!backdropEl) return;
  backdropEl.addEventListener('click', (e) => {
    if (e.target === backdropEl) {
      backdropEl.hidden = true;
    }
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProductModal();
    closeCategoryModal();
    closePackModal();
    closeConfirmModal();
    closeMobileDrawer();
    if (activityPopover) activityPopover.hidden = true;
  }
});

if (settingsForm) {
  settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (settingsSaveBtn) settingsSaveBtn.disabled = true;
    try {
      await repo.saveSettings({
        storeNameAr: setStoreAr.value.trim(),
        storeNameEn: setStoreEn.value.trim(),
        whatsappNumber: setWhatsapp.value.trim(),
        displayPhone: setPhone.value.trim(),
        workingHours: setHours.value.trim(),
        city: setCity.value.trim(),
        instagramUrl: setIg.value.trim(),
        facebookUrl: setFb.value.trim(),
        tiktokUrl: setTt.value.trim(),
      });
      await reloadAndRender();
      showToast('تم حفظ إعدادات المتجر في Supabase بنجاح');
    } catch (err) {
      showToast(err.message || 'تعذر حفظ الإعدادات.', true);
    } finally {
      if (settingsSaveBtn) settingsSaveBtn.disabled = false;
    }
  });
}

if (refreshCloudDataBtn) {
  refreshCloudDataBtn.addEventListener('click', async () => {
    refreshCloudDataBtn.disabled = true;
    try {
      await reloadAndRender();
      showToast('تم تحديث البيانات من Supabase بنجاح');
    } catch (err) {
      showToast(err.message || 'تعذر تحديث البيانات من الخادم.', true);
    } finally {
      refreshCloudDataBtn.disabled = false;
    }
  });
}

/* ---------------- Supabase Auth Gate & Lifecycle ---------------- */
function resetLocalSnapshot() {
  currentAdmin = null;
  snapshot = {
    products: [],
    categories: [],
    packs: [],
    settings: {},
    activityLog: [],
  };
}

function showAuthLogin(errorMessage = '') {
  if (adminShell) adminShell.hidden = true;
  if (authGate) authGate.hidden = false;
  if (authCheckingBox) authCheckingBox.hidden = true;
  if (authLoginForm) authLoginForm.hidden = false;
  if (authErrorBox) {
    authErrorBox.textContent = errorMessage;
    authErrorBox.hidden = !errorMessage;
  }
  refreshLucideIcons();
}

async function enterAuthenticatedDashboard(adminProfile) {
  currentAdmin = adminProfile;
  if (adminProfileRole) {
    adminProfileRole.textContent = adminProfile.role === 'super_admin' ? 'المشرف العام' : 'مدير المتجر';
  }
  if (adminProfileEmail) {
    adminProfileEmail.textContent = adminProfile.email || '';
  }
  if (authPasswordInput) authPasswordInput.value = '';
  if (authErrorBox) authErrorBox.hidden = true;
  if (authGate) authGate.hidden = true;
  if (adminShell) adminShell.hidden = false;

  await reloadAndRender();
  switchView(activeView);
}

if (authLoginForm) {
  authLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (authErrorBox) authErrorBox.hidden = true;
    const submitLabel = authSubmitBtn?.querySelector('span');
    if (authSubmitBtn) authSubmitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = 'جاري التحقق...';

    try {
      const adminProfile = await repo.signInWithEmail(authEmailInput?.value, authPasswordInput?.value);
      await enterAuthenticatedDashboard(adminProfile);
      showToast('تم تسجيل الدخول إلى لوحة التحكم بنجاح');
    } catch (err) {
      showAuthLogin(err.message || 'تعذر تسجيل الدخول.');
    } finally {
      if (authSubmitBtn) authSubmitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = 'تسجيل الدخول';
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    closeMobileDrawer();
    try {
      await repo.signOut();
    } catch {
      // Proceed cleanly to locked state even if network signOut fails
    }
    resetLocalSnapshot();
    showAuthLogin('');
    showToast('تم تسجيل الخروج من لوحة الإدارة');
  });
}

/* ---------------- Global Image Fallback Resilience ---------------- */
document.addEventListener(
  'error',
  (e) => {
    const imgEl = e.target;
    if (imgEl && imgEl.tagName === 'IMG' && imgEl.id !== 'prod-image-preview') {
      if (!imgEl.dataset.fallbackApplied) {
        imgEl.dataset.fallbackApplied = '1';
        imgEl.src = '/assets/images/product-honey.webp';
      }
    }
  },
  true
);

/* ---------------- Initialize Dashboard with Live Auth ---------------- */
async function bootstrapAdmin() {
  refreshLucideIcons();
  if (!repo.isConfigured && !repo.isDemoMode) {
    showAuthLogin(
      'لم يتم العثور على إعدادات Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) في ملف .env.local.'
    );
    return;
  }

  if (repo.isDemoMode) {
    const authDescEl = authLoginForm?.querySelector('.auth-desc');
    if (authDescEl) {
      authDescEl.textContent =
        'وضع المعاينة المحلية (بدون اتصال Supabase): يمكنك تسجيل الدخول بأي بريد إلكتروني وكلمة مرور لإدارة الكتالوج محلياً.';
    }
  }

  repo.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && currentAdmin) {
      resetLocalSnapshot();
      showAuthLogin('');
    }
  });

  try {
    const adminProfile = await repo.getAuthenticatedAdmin();
    if (adminProfile) {
      await enterAuthenticatedDashboard(adminProfile);
    } else {
      showAuthLogin('');
    }
  } catch (err) {
    showAuthLogin(err.message || 'يرجى تسجيل الدخول للمتابعة.');
  }
}

bootstrapAdmin();
