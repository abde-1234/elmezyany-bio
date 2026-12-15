/* =========================================================
   ELMEZYANY BIO | المزياني بيو
   Public Storefront JavaScript — Live Supabase Synchronization,
   Filtering, Modal + Lightbox, Persistent Cart, Packs, Wholesale,
   FAQ, Order Form Review, Privacy Consent & Optional Analytics
   ========================================================= */

import { createIcons, ShieldUser, ShoppingBasket } from 'lucide';
import {
  DEFAULT_STORE_SETTINGS,
  FALLBACK_PRODUCT_IMAGE,
  fetchPublicStorefrontData,
} from './public-supabase.js';

const SITE_CONFIG = {
  whatsappNumber: DEFAULT_STORE_SETTINGS.whatsappNumber,
  displayPhone: DEFAULT_STORE_SETTINGS.displayPhone,
  workingHours: DEFAULT_STORE_SETTINGS.workingHours,
  city: DEFAULT_STORE_SETTINGS.city,
  canonicalBaseUrl: DEFAULT_STORE_SETTINGS.canonicalUrl,
  instagramUrl: DEFAULT_STORE_SETTINGS.instagramUrl,
  facebookUrl: DEFAULT_STORE_SETTINGS.facebookUrl,
  tiktokUrl: DEFAULT_STORE_SETTINGS.tiktokUrl,
  cartStorageKey: 'elmezyany_bio_cart_v1',
  consentStorageKey: 'elmezyany_bio_tracking_consent_v1',
};

/* Optional analytics — disabled by default until valid IDs AND user consent exist */
const TRACKING_CONFIG = {
  enabled: false,
  metaPixelId: '',
  ga4MeasurementId: '',
  tiktokPixelId: '',
};

/* Prepared container for verified approved customer reviews only.
   Section stays hidden in DOM while empty. */
const VERIFIED_REVIEWS = [];

/* ---------------- Live Catalog & Store State ---------------- */
let catalogCategories = [];
let catalogProducts = [];
let catalogPacks = [];
let productsById = {};
let hasCatalogLoaded = false;
let isSyncLoading = true;
let syncErrorMessage = '';

let cart = loadRawCart();
let activeCategory = 'all';
let isAllCategoryExpanded = false;
let searchQuery = '';
let activeModalProductId = null;
let selectedModalVariant = '';
let modalQty = 1;
let toastTimer = null;
let stickyCartHideTimer = null;
let trackingScriptsInitialized = false;

/* ---------------- Storage Helpers ---------------- */
function loadRawCart() {
  try {
    const raw = localStorage.getItem(SITE_CONFIG.cartStorageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === 'string' && Number(item.qty) > 0)
      .map((item) => ({
        id: item.id,
        qty: Math.min(999, Math.max(1, Math.round(Number(item.qty)))),
        variant: typeof item.variant === 'string' ? item.variant.trim() : '',
      }));
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(SITE_CONFIG.cartStorageKey, JSON.stringify(cart));
  } catch {
    // Private browsing or quota fallback
  }
}

function reconcileCartWithLiveCatalog() {
  const beforeCount = cart.length;
  cart = cart.filter((item) => {
    const product = productsById[item.id];
    return Boolean(product && product.isVisible && product.isAvailable);
  });
  if (cart.length !== beforeCount) {
    saveCart();
  }
}

function hasUserConsent() {
  try {
    return localStorage.getItem(SITE_CONFIG.consentStorageKey) === 'granted';
  } catch {
    return false;
  }
}

function setUserConsent(granted) {
  try {
    localStorage.setItem(SITE_CONFIG.consentStorageKey, granted ? 'granted' : 'denied');
  } catch {
    // Ignore storage error
  }
  if (granted) {
    initTrackingIfAllowed();
  }
}

/* ---------------- Privacy-Safe Optional Analytics ---------------- */
function isValidGa4Id(id) {
  return /^G-[A-Z0-9]{6,14}$/i.test((id || '').trim());
}

function isValidPixelId(id) {
  return /^[A-Z0-9]{8,24}$/i.test((id || '').trim());
}

function initTrackingIfAllowed() {
  if (trackingScriptsInitialized || !TRACKING_CONFIG.enabled || !hasUserConsent()) {
    return;
  }

  let injectedAny = false;

  if (isValidGa4Id(TRACKING_CONFIG.ga4MeasurementId)) {
    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(TRACKING_CONFIG.ga4MeasurementId)}`;
    document.head.appendChild(gaScript);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', TRACKING_CONFIG.ga4MeasurementId, { anonymize_ip: true });
    injectedAny = true;
  }

  if (isValidPixelId(TRACKING_CONFIG.metaPixelId)) {
    /* eslint-disable */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', TRACKING_CONFIG.metaPixelId);
    injectedAny = true;
  }

  if (isValidPixelId(TRACKING_CONFIG.tiktokPixelId)) {
    const ttScript = document.createElement('script');
    ttScript.async = true;
    ttScript.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(TRACKING_CONFIG.tiktokPixelId)}&lib=ttq`;
    document.head.appendChild(ttScript);
    injectedAny = true;
  }

  if (injectedAny) {
    trackingScriptsInitialized = true;
    trackEvent('PageView');
  }
}

function sanitizeTrackingPayload(meta = {}) {
  const safe = {};
  const blockedKeys = new Set([
    'name',
    'fullname',
    'customername',
    'phone',
    'telephone',
    'mobile',
    'address',
    'city',
    'notes',
    'query',
    'search_term',
  ]);

  Object.entries(meta).forEach(([key, value]) => {
    if (blockedKeys.has(key.toLowerCase())) return;
    if (value === null || value === undefined || value === '') return;
    safe[key] = value;
  });

  if (safe.productId && productsById[safe.productId]?.isSensitiveInterest) {
    delete safe.productId;
    delete safe.productName;
    safe.category = 'general';
  }

  return safe;
}

const SUPPORTED_TRACKING_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'ProductSearch',
  'AddToCart',
  'RemoveFromCart',
  'InitiateCheckout',
  'WhatsAppClick',
  'WholesaleInquiry',
  'PhoneClick',
]);

function trackEvent(eventName, meta = {}) {
  if (!SUPPORTED_TRACKING_EVENTS.has(eventName)) return;
  if (!TRACKING_CONFIG.enabled || !hasUserConsent()) return;
  initTrackingIfAllowed();

  const safeMeta = sanitizeTrackingPayload(meta);

  if (typeof window.gtag === 'function' && isValidGa4Id(TRACKING_CONFIG.ga4MeasurementId)) {
    window.gtag('event', eventName, safeMeta);
  }
  if (typeof window.fbq === 'function' && isValidPixelId(TRACKING_CONFIG.metaPixelId)) {
    const standardMetaEvents = new Set(['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout']);
    if (standardMetaEvents.has(eventName)) {
      window.fbq('track', eventName, safeMeta);
    } else {
      window.fbq('trackCustom', eventName, safeMeta);
    }
  }
  if (window.ttq && typeof window.ttq.track === 'function' && isValidPixelId(TRACKING_CONFIG.tiktokPixelId)) {
    window.ttq.track(eventName, safeMeta);
  }
}

/* ---------------- DOM Elements ---------------- */
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

const categoryTabsContainer = document.getElementById('category-tabs');
const searchInput = document.getElementById('product-search-input');
const searchClearBtn = document.getElementById('product-search-clear');
const productsGrid = document.getElementById('products-grid');
const catalogMoreWrap = document.getElementById('catalog-more-wrap');
const catalogShowMoreBtn = document.getElementById('catalog-show-more-btn');
const catalogMoreLabel = document.getElementById('catalog-more-label');
const productsEmptyState = document.getElementById('products-empty-state');
const emptyStateText = document.getElementById('empty-state-text');
const resetCatalogFiltersBtn = document.getElementById('reset-catalog-filters');
const catalogErrorState = document.getElementById('catalog-error-state');
const catalogErrorText = document.getElementById('catalog-error-text');
const catalogRetryBtn = document.getElementById('catalog-retry-btn');

const packsSection = document.getElementById('packs');
const packsGrid = document.getElementById('packs-grid');
const packsErrorState = document.getElementById('packs-error-state');
const packsRetryBtn = document.getElementById('packs-retry-btn');

const cartToggleBtn = document.getElementById('cart-toggle-btn');
const mobileBarCartBtn = document.getElementById('mobile-bar-cart-btn');
const cartBadge = document.getElementById('cart-badge');
const mobileBarCartBadge = document.getElementById('mobile-bar-cart-badge');
const cartDrawer = document.getElementById('cart-drawer');
const cartBackdrop = document.getElementById('cart-backdrop');
const cartCloseBtn = document.getElementById('cart-close-btn');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartDrawerFooter = document.getElementById('cart-drawer-footer');
const cartTotalQtyEl = document.getElementById('cart-total-qty');
const cartPriceStatusEl = document.getElementById('cart-price-status');
const cartTransferBtn = document.getElementById('cart-transfer-btn');
const cartClearBtn = document.getElementById('cart-clear-btn');

const productModal = document.getElementById('product-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalZoomBtn = document.getElementById('modal-zoom-btn');
const modalImg = document.getElementById('modal-product-img');
const modalCategoryKicker = document.getElementById('modal-product-category');
const modalTitle = document.getElementById('modal-product-title');
const modalDesc = document.getElementById('modal-product-desc');
const modalPriceCurrent = document.getElementById('modal-price-current');
const modalPricePrev = document.getElementById('modal-price-prev');
const modalAvailability = document.getElementById('modal-availability');
const modalIngredientsBlock = document.getElementById('modal-ingredients-block');
const modalIngredientsText = document.getElementById('modal-ingredients-text');
const modalVariantsChips = document.getElementById('modal-variants-chips');
const modalVariantsNote = document.getElementById('modal-variants-note');
const modalPackagingRef = document.getElementById('modal-packaging-ref');
const modalQtyVal = document.getElementById('modal-qty-val');
const modalQtyPlus = document.getElementById('modal-qty-plus');
const modalQtyMinus = document.getElementById('modal-qty-minus');
const modalAddToCartBtn = document.getElementById('modal-add-to-cart');
const modalOrderNowBtn = document.getElementById('modal-order-now');
const modalFillFormBtn = document.getElementById('modal-fill-form-btn');

const imageLightbox = document.getElementById('image-lightbox');
const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
const lightboxImg = document.getElementById('lightbox-img');

const privacyModal = document.getElementById('privacy-modal');
const openPrivacyBtn = document.getElementById('open-privacy-btn');
const privacyCloseBtn = document.getElementById('privacy-close-btn');
const consentAnalyticsToggle = document.getElementById('consent-analytics-toggle');

const reviewsSection = document.getElementById('reviews');
const reviewsCarousel = document.getElementById('reviews-carousel');
const wholesaleInquiryBtn = document.getElementById('wholesale-inquiry-btn');
const faqAccordion = document.getElementById('faq-accordion');

const orderForm = document.getElementById('whatsapp-order-form');
const customerNameInput = document.getElementById('customer-name');
const customerPhoneInput = document.getElementById('customer-phone');
const orderProductSelect = document.getElementById('order-product');
const orderVariantWrap = document.getElementById('order-variant-wrap');
const orderVariantSelect = document.getElementById('order-variant');
const customerCitySelect = document.getElementById('customer-city');
const customCityWrap = document.getElementById('custom-city-wrap');
const customCityInput = document.getElementById('custom-city-input');
const orderQtyInput = document.getElementById('order-qty');
const qtyPlusBtn = document.getElementById('qty-plus');
const qtyMinusBtn = document.getElementById('qty-minus');
const customerAddressInput = document.getElementById('customer-address');
const orderNotesInput = document.getElementById('order-notes');
const orderLiveReview = document.getElementById('order-live-review');
const orderLiveReviewBody = document.getElementById('order-live-review-body');
const formErrorEl = document.getElementById('form-error');
const whatsappReadyBox = document.getElementById('whatsapp-ready-box');
const whatsappDirectLink = document.getElementById('whatsapp-direct-link');

const orderCartSummary = document.getElementById('order-cart-summary');
const orderCartList = document.getElementById('order-cart-list');
const openCartFromFormBtn = document.getElementById('open-cart-from-form');
const footerStoreMeta = document.getElementById('footer-store-meta');
const stickyCartBar = document.getElementById('sticky-cart-bar');
const stickyCartMeta = document.getElementById('sticky-cart-meta');
const stickyCartOpenBtn = document.getElementById('sticky-cart-open-btn');
const toastBanner = document.getElementById('toast-banner');

/* ---------------- Utility Helpers ---------------- */
function showToast(message) {
  if (!toastBanner) return;
  toastBanner.textContent = message;
  toastBanner.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastBanner.hidden = true;
  }, 2600);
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

function getProductOptionsList(product) {
  if (!product) return [];
  const merged = [
    ...(product.weights || []),
    ...(product.volumes || []),
    ...(product.variants || []),
  ].filter(Boolean);
  return Array.from(new Set(merged));
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMadPrice(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.00$/, '');
}

function normalizeTelHref(displayPhone, whatsappNumber) {
  const digits = String(displayPhone || '').replace(/\D+/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    return `tel:+212${digits.slice(1)}`;
  }
  if (digits.startsWith('212') && digits.length >= 11) {
    return `tel:+${digits}`;
  }
  const waDigits = String(whatsappNumber || '').replace(/\D+/g, '');
  return waDigits ? `tel:+${waDigits}` : 'tel:+212666634676';
}

function openExternalLink(url) {
  const tempLink = document.createElement('a');
  tempLink.href = url;
  tempLink.target = '_blank';
  tempLink.rel = 'noopener noreferrer';
  document.body.appendChild(tempLink);
  tempLink.click();
  tempLink.remove();
}

function hasAnyOverlayOpen() {
  return Boolean(
    (productModal && !productModal.hidden) ||
      (imageLightbox && !imageLightbox.hidden) ||
      (privacyModal && !privacyModal.hidden) ||
      (cartDrawer && !cartDrawer.hidden)
  );
}

function syncBodyScrollLock() {
  document.body.classList.toggle('modal-open', hasAnyOverlayOpen());
  syncStickyCartBar();
}

function buildWhatsAppUrl(lines) {
  const encodedMessage = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodedMessage}`;
}

/* Global safe image fallback */
document.addEventListener(
  'error',
  (event) => {
    const target = event.target;
    if (!(target instanceof HTMLImageElement)) return;
    if (target.dataset.fallbackApplied === '1') return;
    target.dataset.fallbackApplied = '1';
    target.src = FALLBACK_PRODUCT_IMAGE;
  },
  true
);

/* ---------------- Dynamic Store Settings Sync ---------------- */
function applyStoreSettings(settings) {
  const safe = {
    ...DEFAULT_STORE_SETTINGS,
    ...(settings || {}),
  };

  SITE_CONFIG.whatsappNumber = safe.whatsappNumber;
  SITE_CONFIG.displayPhone = safe.displayPhone;
  SITE_CONFIG.workingHours = safe.workingHours || '';
  SITE_CONFIG.city = safe.city || '';
  SITE_CONFIG.canonicalBaseUrl = safe.canonicalUrl || DEFAULT_STORE_SETTINGS.canonicalUrl;
  SITE_CONFIG.instagramUrl = safe.instagramUrl || DEFAULT_STORE_SETTINGS.instagramUrl;
  SITE_CONFIG.facebookUrl = safe.facebookUrl || DEFAULT_STORE_SETTINGS.facebookUrl;
  SITE_CONFIG.tiktokUrl = safe.tiktokUrl || DEFAULT_STORE_SETTINGS.tiktokUrl;

  const jsonLdScript = document.getElementById('structured-data-graph');
  if (jsonLdScript && jsonLdScript.textContent) {
    try {
      const parsed = JSON.parse(jsonLdScript.textContent);
      if (Array.isArray(parsed['@graph'])) {
        const org = parsed['@graph'].find((node) => node['@type'] === 'Organization');
        if (org) {
          const intlPhone = `+${SITE_CONFIG.whatsappNumber}`;
          org.telephone = intlPhone;
          if (org.contactPoint) org.contactPoint.telephone = intlPhone;
          org.sameAs = [
            SITE_CONFIG.instagramUrl,
            SITE_CONFIG.facebookUrl,
            SITE_CONFIG.tiktokUrl,
          ].filter(Boolean);
          jsonLdScript.textContent = JSON.stringify(parsed);
        }
      }
    } catch {
      // Keep initial static JSON-LD intact on parse failure
    }
  }

  const waBaseHref = `https://wa.me/${SITE_CONFIG.whatsappNumber}`;
  document.querySelectorAll('[data-wa-link]').forEach((el) => {
    el.setAttribute('href', waBaseHref);
  });

  const telHref = normalizeTelHref(SITE_CONFIG.displayPhone, SITE_CONFIG.whatsappNumber);
  document.querySelectorAll('[data-phone-link]').forEach((el) => {
    el.setAttribute('href', telHref);
  });
  document.querySelectorAll('[data-phone-display]').forEach((el) => {
    el.textContent = SITE_CONFIG.displayPhone;
  });

  if (SITE_CONFIG.instagramUrl) {
    document.querySelectorAll('[data-social-instagram]').forEach((el) => {
      el.setAttribute('href', SITE_CONFIG.instagramUrl);
    });
  }
  if (SITE_CONFIG.facebookUrl) {
    document.querySelectorAll('[data-social-facebook]').forEach((el) => {
      el.setAttribute('href', SITE_CONFIG.facebookUrl);
    });
  }
  if (SITE_CONFIG.tiktokUrl) {
    document.querySelectorAll('[data-social-tiktok]').forEach((el) => {
      el.setAttribute('href', SITE_CONFIG.tiktokUrl);
    });
  }

  document.querySelectorAll('[data-store-name-ar]').forEach((el) => {
    el.textContent = safe.storeNameAr || DEFAULT_STORE_SETTINGS.storeNameAr;
  });
  document.querySelectorAll('[data-store-name-en]').forEach((el) => {
    el.textContent = safe.storeNameEn || DEFAULT_STORE_SETTINGS.storeNameEn;
  });

  if (footerStoreMeta) {
    const parts = [];
    if (SITE_CONFIG.city) parts.push(SITE_CONFIG.city);
    if (SITE_CONFIG.workingHours) parts.push(`أوقات العمل: ${SITE_CONFIG.workingHours}`);
    if (parts.length > 0) {
      footerStoreMeta.textContent = parts.join(' • ');
      footerStoreMeta.hidden = false;
    } else {
      footerStoreMeta.textContent = '';
      footerStoreMeta.hidden = true;
    }
  }
}

/* ---------------- Mobile Menu & Anchor Scroll ---------------- */
function closeMobileMenu() {
  if (!mobileNav || !menuToggleBtn) return;
  mobileNav.hidden = true;
  menuToggleBtn.setAttribute('aria-expanded', 'false');
}

if (menuToggleBtn && mobileNav) {
  menuToggleBtn.addEventListener('click', () => {
    const isHidden = mobileNav.hidden;
    mobileNav.hidden = !isHidden;
    menuToggleBtn.setAttribute('aria-expanded', String(isHidden));
  });
}

mobileNavLinks.forEach((link) => {
  link.addEventListener('click', closeMobileMenu);
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const targetId = anchor.getAttribute('href');
    if (!targetId || targetId === '#') return;
    const targetEl = document.querySelector(targetId);
    if (!targetEl) return;
    e.preventDefault();
    closeMobileMenu();
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

/* ---------------- Loading & Error States ---------------- */
function renderLoadingSkeletons() {
  isSyncLoading = true;
  syncErrorMessage = '';

  if (catalogErrorState) catalogErrorState.hidden = true;
  if (packsErrorState) packsErrorState.hidden = true;
  if (productsEmptyState) productsEmptyState.hidden = true;
  if (catalogMoreWrap) catalogMoreWrap.hidden = true;

  if (productsGrid) {
    productsGrid.setAttribute('aria-busy', 'true');
    productsGrid.innerHTML = Array.from({ length: 6 })
      .map(
        () => `
          <div class="product-card product-card-skeleton" aria-hidden="true">
            <div class="product-card-body">
              <div class="skeleton-line skeleton-title"></div>
              <div class="skeleton-line skeleton-desc"></div>
              <div class="skeleton-line skeleton-btn"></div>
            </div>
            <div class="product-media skeleton-media"></div>
          </div>
        `
      )
      .join('');
  }

  if (packsSection) packsSection.hidden = false;
  if (packsGrid) {
    packsGrid.setAttribute('aria-busy', 'true');
    packsGrid.innerHTML = Array.from({ length: 3 })
      .map(
        () => `
          <div class="pack-card pack-card-skeleton" aria-hidden="true">
            <div class="pack-collage skeleton-media"></div>
            <div class="pack-content">
              <div class="skeleton-line skeleton-title"></div>
              <div class="skeleton-line skeleton-desc"></div>
              <div class="skeleton-line skeleton-btn"></div>
            </div>
          </div>
        `
      )
      .join('');
  }
}

function renderSyncErrorState(message) {
  isSyncLoading = false;
  syncErrorMessage = message || 'تعذر تحميل المنتجات حالياً. يرجى المحاولة مجدداً.';

  if (packsSection) packsSection.hidden = false;
  if (productsGrid) {
    productsGrid.removeAttribute('aria-busy');
    productsGrid.innerHTML = '';
  }
  if (packsGrid) {
    packsGrid.removeAttribute('aria-busy');
    packsGrid.innerHTML = '';
  }
  if (catalogMoreWrap) catalogMoreWrap.hidden = true;
  if (productsEmptyState) productsEmptyState.hidden = true;

  if (catalogErrorText) {
    catalogErrorText.textContent = syncErrorMessage;
  }
  if (catalogErrorState) catalogErrorState.hidden = false;
  if (packsErrorState) packsErrorState.hidden = false;
  syncStickyCartBar();
}

/* ---------------- Dynamic Rendering (Categories, Products, Packs, Dropdown) ---------------- */
function renderCategoryTabs() {
  if (!categoryTabsContainer) return;

  const validSlugs = new Set(catalogCategories.map((c) => c.slug));
  if (activeCategory !== 'all' && !validSlugs.has(activeCategory)) {
    activeCategory = 'all';
    isAllCategoryExpanded = false;
  }

  const tabsHtml = [
    `<button type="button" class="category-pill${activeCategory === 'all' ? ' is-active' : ''}" role="tab" aria-selected="${activeCategory === 'all'}" data-category="all">الكل</button>`,
    ...catalogCategories.map((cat) => {
      const isSelected = activeCategory === cat.slug;
      return `<button type="button" class="category-pill${isSelected ? ' is-active' : ''}" role="tab" aria-selected="${isSelected}" data-category="${escapeHtml(cat.slug)}">${escapeHtml(cat.name)}</button>`;
    }),
  ].join('');

  categoryTabsContainer.innerHTML = tabsHtml;
}

function buildProductMetaHtml(product) {
  const pills = [];

  if (typeof product.priceMad === 'number') {
    const oldPriceHtml =
      typeof product.previousPriceMad === 'number' && product.previousPriceMad > product.priceMad
        ? `<span class="product-price-old">${formatMadPrice(product.previousPriceMad)} درهم</span>`
        : '';
    pills.push(
      `<span class="product-price-tag">${formatMadPrice(product.priceMad)} درهم ${oldPriceHtml}</span>`
    );
  } else {
    pills.push('<span class="product-price-tag is-on-request">حسب الطلب</span>');
  }

  if (product.weightLabel) {
    pills.push(`<span class="product-weight-tag">${escapeHtml(product.weightLabel)}</span>`);
  }

  if (!product.isAvailable) {
    pills.push('<span class="product-unavail-badge">غير متوفر حالياً</span>');
  }

  return pills.length > 0 ? `<div class="product-meta-row">${pills.join('')}</div>` : '';
}

function syncCatalogAndDropdownFromLiveData() {
  const seenIds = new Set();
  const uniqueCatalog = catalogProducts.filter((item) => {
    if (!item || !item.id || seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });

  if (productsGrid) {
    productsGrid.removeAttribute('aria-busy');
    productsGrid.innerHTML = uniqueCatalog
      .map((product, idx) => {
        const isOddLast = idx === uniqueCatalog.length - 1 && uniqueCatalog.length % 2 === 1;
        const unavailClass = product.isAvailable ? '' : ' is-unavailable';
        const btnLabel = product.isAvailable ? 'عرض المنتج' : 'التفاصيل (غير متوفر)';
        return `
          <article class="product-card${isOddLast ? ' is-odd-last' : ''}${unavailClass}" data-product-id="${escapeHtml(product.id)}" data-category="${escapeHtml(product.category)}">
            <div class="product-card-body">
              <div class="product-card-text">
                <h3 class="product-title">${escapeHtml(product.name)}</h3>
                <p class="product-desc">${escapeHtml(product.desc)}</p>
                ${buildProductMetaHtml(product)}
              </div>
              <button type="button" class="product-btn" data-open-product="${escapeHtml(product.id)}">
                <span>${btnLabel}</span>
                <span class="arrow-glyph" aria-hidden="true">←</span>
              </button>
            </div>
            <div class="product-media">
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt || product.name)}" loading="lazy" decoding="async" width="400" height="400" referrerpolicy="no-referrer" />
            </div>
          </article>
        `;
      })
      .join('');
    productsGrid.setAttribute('data-catalog-count', String(uniqueCatalog.length));
  }

  if (orderProductSelect) {
    const previousValue = orderProductSelect.value;
    orderProductSelect.innerHTML = [
      '<option value="">اختر المنتج</option>',
      ...uniqueCatalog.map((product) => {
        const optValue = product.orderValue || product.name;
        const suffix = product.isAvailable ? '' : ' (غير متوفر حالياً)';
        const disabledAttr = product.isAvailable ? '' : ' disabled';
        return `<option value="${escapeHtml(optValue)}"${disabledAttr}>${escapeHtml(product.name + suffix)}</option>`;
      }),
      '<option value="منتجات أخرى">منتجات أخرى</option>',
      '<option value="طلب بالجملة">طلب بالجملة</option>',
    ].join('');

    if (previousValue) {
      const matchingAvailable = uniqueCatalog.find(
        (p) => (p.orderValue || p.name) === previousValue && p.isAvailable
      );
      if (matchingAvailable || previousValue === 'منتجات أخرى' || previousValue === 'طلب بالجملة') {
        orderProductSelect.value = previousValue;
      } else {
        orderProductSelect.value = '';
      }
    }
  }
}

function renderDynamicPacks() {
  if (!packsGrid) return;
  packsGrid.removeAttribute('aria-busy');
  if (packsErrorState) packsErrorState.hidden = true;

  if (catalogPacks.length === 0) {
    packsGrid.innerHTML = '';
    if (packsSection) packsSection.hidden = true;
    return;
  }

  if (packsSection) packsSection.hidden = false;
  packsGrid.innerHTML = catalogPacks
    .map((pack) => {
      const items = Array.isArray(pack.items) ? pack.items : [];
      const thumbs = items.slice(0, 3);
      const collageClass = thumbs.length === 2 ? 'pack-collage pack-collage-2' : 'pack-collage';
      const thumbsHtml = (thumbs.length > 0 ? thumbs : [{ image: FALLBACK_PRODUCT_IMAGE }])
        .map(
          (item) =>
            `<img src="${escapeHtml(item.image || FALLBACK_PRODUCT_IMAGE)}" alt="" class="pack-thumb" loading="lazy" decoding="async" width="120" height="120" referrerpolicy="no-referrer" />`
        )
        .join('');

      const itemNames = items.map((item) => item.name).filter(Boolean);
      const itemsListHtml = itemNames.map((name) => `<li>${escapeHtml(name)}</li>`).join('');
      const packItemsJoined = itemNames.join('، ');

      const metaBadges = [];
      if (typeof pack.priceMad === 'number') {
        metaBadges.push(`<span class="pack-price-badge">${formatMadPrice(pack.priceMad)} درهم</span>`);
      }
      if (!pack.isAvailable) {
        metaBadges.push('<span class="pack-unavail-badge">غير متوفر حالياً</span>');
      }
      const packMetaHtml = metaBadges.length > 0 ? `<div class="pack-meta-row">${metaBadges.join('')}</div>` : '';

      const disabledAttr = pack.isAvailable ? '' : ' disabled';
      const ctaText = pack.isAvailable ? 'استفسر عن الباقة' : 'غير متوفرة حالياً';

      return `
        <article class="pack-card${pack.isAvailable ? '' : ' is-unavailable'}" data-pack-id="${escapeHtml(pack.id)}">
          <div class="${collageClass}" aria-hidden="true">
            ${thumbsHtml}
          </div>
          <div class="pack-content">
            <h3 class="pack-title">${escapeHtml(pack.name)}</h3>
            ${itemsListHtml ? `<ul class="pack-items-list">${itemsListHtml}</ul>` : ''}
            ${packMetaHtml}
            <p class="pack-note">${escapeHtml(pack.note)}</p>
            <button
              type="button"
              class="product-btn pack-cta-btn"
              data-pack-id="${escapeHtml(pack.id)}"
              data-pack-name="${escapeHtml(pack.name)}"
              data-pack-items="${escapeHtml(packItemsJoined)}"
              ${disabledAttr}
            >
              <span>${ctaText}</span>
              <span class="arrow-glyph" aria-hidden="true">←</span>
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

/* ---------------- Catalog Filtering & Search ---------------- */
function applyCatalogFilters() {
  if (!productsGrid) return;
  if (isSyncLoading || syncErrorMessage) return;

  const catalogCount = catalogProducts.length;
  const hasAnyFeatured = catalogProducts.some((p) => Boolean(p.featuredInAll));
  const normalizedQuery = normalizeArabic(searchQuery);
  const isAllDefaultView = activeCategory === 'all' && !normalizedQuery;
  const cards = Array.from(productsGrid.querySelectorAll('.product-card'));
  const visibleCards = [];

  cards.forEach((card) => {
    card.classList.remove('is-odd-last');
    const id = card.getAttribute('data-product-id');
    const product = productsById[id];
    if (!product) {
      card.hidden = true;
      return;
    }

    const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
    const searchableText = normalizeArabic(
      `${product.name} ${product.desc} ${product.categoryLabel} ${getProductOptionsList(product).join(' ')}`
    );
    const matchesSearch = !normalizedQuery || searchableText.includes(normalizedQuery);
    const matchesFeatured =
      !isAllDefaultView || isAllCategoryExpanded || !hasAnyFeatured || Boolean(product.featuredInAll);

    const visible = matchesCategory && matchesSearch && matchesFeatured;
    card.hidden = !visible;
    if (visible) {
      visibleCards.push(card);
    }
  });

  if (visibleCards.length % 2 === 1) {
    visibleCards[visibleCards.length - 1].classList.add('is-odd-last');
  }

  if (catalogMoreWrap && catalogShowMoreBtn && catalogMoreLabel) {
    if (
      (isAllDefaultView && catalogCount > visibleCards.length) ||
      (isAllDefaultView && isAllCategoryExpanded && hasAnyFeatured && catalogCount > 6)
    ) {
      catalogMoreWrap.hidden = false;
      catalogShowMoreBtn.setAttribute('aria-expanded', String(isAllCategoryExpanded));
      catalogMoreLabel.textContent = isAllCategoryExpanded
        ? 'عرض منتجات أقل'
        : `عرض جميع المنتجات (${catalogCount})`;
    } else {
      catalogMoreWrap.hidden = true;
    }
  }

  if (productsEmptyState) {
    if (emptyStateText) {
      emptyStateText.textContent =
        catalogCount === 0
          ? 'لا توجد منتجات معروضة حالياً، تواصل معنا عبر واتساب للمساعدة.'
          : 'لم يتم العثور على المنتج، تواصل معنا للمساعدة.';
    }
    productsEmptyState.hidden = visibleCards.length > 0;
  }
}

if (catalogShowMoreBtn) {
  catalogShowMoreBtn.addEventListener('click', () => {
    isAllCategoryExpanded = !isAllCategoryExpanded;
    applyCatalogFilters();
    if (!isAllCategoryExpanded) {
      const productsSection = document.getElementById('products');
      if (productsSection) {
        productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
}

if (categoryTabsContainer) {
  categoryTabsContainer.addEventListener('click', (e) => {
    const pill = e.target.closest('.category-pill');
    if (!pill) return;
    const nextCategory = pill.getAttribute('data-category') || 'all';
    activeCategory = nextCategory;
    isAllCategoryExpanded = false;

    categoryTabsContainer.querySelectorAll('.category-pill').forEach((tab) => {
      const selected = tab === pill;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });

    applyCatalogFilters();
  });
}

let searchTrackDebounce = null;
if (searchInput) {
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    if (searchClearBtn) {
      searchClearBtn.hidden = searchQuery.trim().length === 0;
    }
    applyCatalogFilters();

    clearTimeout(searchTrackDebounce);
    if (searchQuery.trim().length >= 2) {
      searchTrackDebounce = setTimeout(() => {
        trackEvent('ProductSearch', { category: activeCategory });
      }, 650);
    }
  });
}

if (searchClearBtn && searchInput) {
  searchClearBtn.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    searchClearBtn.hidden = true;
    applyCatalogFilters();
    searchInput.focus();
  });
}

if (resetCatalogFiltersBtn) {
  resetCatalogFiltersBtn.addEventListener('click', () => {
    activeCategory = 'all';
    isAllCategoryExpanded = false;
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    if (searchClearBtn) searchClearBtn.hidden = true;
    if (categoryTabsContainer) {
      categoryTabsContainer.querySelectorAll('.category-pill').forEach((tab) => {
        const isAll = tab.getAttribute('data-category') === 'all';
        tab.classList.toggle('is-active', isAll);
        tab.setAttribute('aria-selected', String(isAll));
      });
    }
    applyCatalogFilters();
  });
}

/* ---------------- Shopping Cart Logic ---------------- */
function getActiveCartItems() {
  if (!hasCatalogLoaded) return [];
  return cart.filter((item) => {
    const product = productsById[item.id];
    return Boolean(product && product.isVisible && product.isAvailable);
  });
}

function getTotalCartQty() {
  return getActiveCartItems().reduce((sum, item) => sum + item.qty, 0);
}

function getCartConfirmedTotalMad() {
  const activeCart = getActiveCartItems();
  if (activeCart.length === 0) return null;
  let total = 0;
  for (const item of activeCart) {
    const product = productsById[item.id];
    if (!product || typeof product.priceMad !== 'number') {
      return null;
    }
    total += product.priceMad * item.qty;
  }
  return total;
}

function formatStickyCartMeta(activeCart, confirmedTotal) {
  const totalQty = activeCart.reduce((sum, item) => sum + item.qty, 0);
  const distinctCount = activeCart.length;

  let qtySummary = '';
  if (distinctCount === 1) {
    qtySummary = totalQty === 1 ? 'منتج واحد (1)' : `${totalQty} قطع`;
  } else {
    qtySummary = `${distinctCount} منتجات · ${totalQty} قطعة`;
  }

  if (confirmedTotal !== null) {
    return `${qtySummary} · ${formatMadPrice(confirmedTotal)} درهم`;
  }
  return qtySummary;
}

function syncStickyCartBar() {
  if (!stickyCartBar || !stickyCartMeta) return;
  const activeCart = getActiveCartItems();
  const shouldShow = activeCart.length > 0 && !hasAnyOverlayOpen();

  clearTimeout(stickyCartHideTimer);

  if (shouldShow) {
    const confirmedTotal = getCartConfirmedTotalMad();
    const metaText = formatStickyCartMeta(activeCart, confirmedTotal);
    stickyCartMeta.textContent = metaText;
    stickyCartBar.setAttribute('aria-label', `سلة مشترياتك — ${metaText}`);
    if (stickyCartOpenBtn) {
      stickyCartOpenBtn.setAttribute('aria-label', `عرض السلة (${metaText})`);
    }
    stickyCartBar.hidden = false;
    document.body.classList.add('has-sticky-cart');
    requestAnimationFrame(() => {
      if (getActiveCartItems().length > 0 && !hasAnyOverlayOpen()) {
        stickyCartBar.classList.add('is-visible');
      }
    });
    return;
  }

  document.body.classList.remove('has-sticky-cart');
  stickyCartBar.classList.remove('is-visible');
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || stickyCartBar.hidden) {
    stickyCartBar.hidden = true;
  } else {
    stickyCartHideTimer = setTimeout(() => {
      if (getActiveCartItems().length === 0 || hasAnyOverlayOpen()) {
        stickyCartBar.hidden = true;
      }
    }, 240);
  }
}

function addToCart(productId, qty = 1, variant = '') {
  const product = productsById[productId];
  if (!product) {
    showToast('تعذر العثور على هذا المنتج في الكتالوج الحالي');
    return;
  }
  if (!product.isAvailable) {
    showToast('هذا المنتج غير متوفر حالياً');
    return;
  }
  const amount = Math.max(1, Math.min(999, Number(qty) || 1));
  const cleanVariant = (variant || '').trim();
  const existing = cart.find((item) => item.id === productId && (item.variant || '') === cleanVariant);

  if (existing) {
    existing.qty = Math.min(999, existing.qty + amount);
  } else {
    cart.push({ id: productId, qty: amount, variant: cleanVariant });
  }

  saveCart();
  renderCart();
  updateOrderLiveReview();
  trackEvent('AddToCart', {
    productId: product.id,
    productName: product.name,
    category: product.category,
    quantity: amount,
  });
  showToast(`تمت إضافة "${product.name}" إلى السلة`);
}

function updateCartItemQty(index, delta) {
  if (index < 0 || index >= cart.length) return;
  const item = cart[index];
  item.qty += delta;
  if (item.qty <= 0) {
    removeCartItem(index);
    return;
  }
  saveCart();
  renderCart();
  updateOrderLiveReview();
}

function removeCartItem(index) {
  if (index < 0 || index >= cart.length) return;
  const [removed] = cart.splice(index, 1);
  saveCart();
  renderCart();
  updateOrderLiveReview();
  if (removed) {
    const product = productsById[removed.id];
    trackEvent('RemoveFromCart', {
      productId: removed.id,
      productName: product ? product.name : undefined,
      category: product ? product.category : undefined,
    });
  }
}

function clearCart() {
  cart = [];
  saveCart();
  renderCart();
  updateOrderLiveReview();
}

function renderCart() {
  const activeCart = getActiveCartItems();

  const totalQty = activeCart.reduce((sum, item) => sum + item.qty, 0);
  if (cartBadge) cartBadge.textContent = String(totalQty);
  if (mobileBarCartBadge) mobileBarCartBadge.textContent = String(totalQty);
  if (cartTotalQtyEl) cartTotalQtyEl.textContent = String(totalQty);
  syncStickyCartBar();

  const confirmedTotal = getCartConfirmedTotalMad();
  if (cartPriceStatusEl) {
    if (confirmedTotal !== null) {
      cartPriceStatusEl.textContent = `المجموع المؤكد: ${formatMadPrice(confirmedTotal)} درهم`;
    } else {
      cartPriceStatusEl.textContent = 'يتم تأكيد الأثمنة عبر واتساب عند مراجعة الطلب';
    }
  }

  if (orderCartSummary && orderCartList) {
    if (activeCart.length === 0) {
      orderCartSummary.hidden = true;
      orderCartList.innerHTML = '';
    } else {
      orderCartSummary.hidden = false;
      orderCartList.innerHTML = activeCart
        .map((item) => {
          const product = productsById[item.id];
          const variantLabel = item.variant ? ` (${escapeHtml(item.variant)})` : '';
          return `<li>${escapeHtml(product.name)}${variantLabel} × ${item.qty}</li>`;
        })
        .join('');
    }
  }

  if (!cartItemsContainer || !cartDrawerFooter) return;
  if (activeCart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <p>سلة مشترياتك فارغة</p>
        <button type="button" class="btn btn-gold cart-empty-cta" id="cart-browse-btn">
          تصفح المنتجات
        </button>
      </div>
    `;
    cartDrawerFooter.hidden = true;
    const browseBtn = document.getElementById('cart-browse-btn');
    if (browseBtn) {
      browseBtn.addEventListener('click', () => {
        closeCartDrawer();
        const productsSection = document.getElementById('products');
        if (productsSection) {
          productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
    return;
  }

  cartDrawerFooter.hidden = false;
  cartItemsContainer.innerHTML = activeCart
    .map((item, idx) => {
      const product = productsById[item.id];
      const variantLine = item.variant
        ? `<div class="cart-item-sub">الحجم/النوع: ${escapeHtml(item.variant)}</div>`
        : '';
      const priceLine =
        typeof product.priceMad === 'number'
          ? `<div class="cart-item-sub">${formatMadPrice(product.priceMad)} درهم للوحدة</div>`
          : `<div class="cart-item-sub">${escapeHtml(product.desc)}</div>`;

      return `
        <div class="cart-item-row" data-cart-index="${idx}">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="cart-item-img" referrerpolicy="no-referrer" />
          <div class="cart-item-info">
            <div class="cart-item-name">${escapeHtml(product.name)}</div>
            ${variantLine}
            ${priceLine}
            <div class="cart-item-controls">
              <button type="button" class="cart-mini-btn" data-cart-inc="${idx}" aria-label="زيادة كمية ${escapeHtml(product.name)}">+</button>
              <span class="cart-item-qty tabular-nums">${item.qty}</span>
              <button type="button" class="cart-mini-btn" data-cart-dec="${idx}" aria-label="إنقاص كمية ${escapeHtml(product.name)}">−</button>
            </div>
          </div>
          <button type="button" class="cart-remove-btn" data-cart-remove="${idx}" aria-label="حذف ${escapeHtml(product.name)}">×</button>
        </div>
      `;
    })
    .join('');
}

function openCartDrawer() {
  if (!cartDrawer || !cartBackdrop || !cartToggleBtn) return;
  renderCart();
  cartDrawer.hidden = false;
  cartBackdrop.hidden = false;
  cartToggleBtn.setAttribute('aria-expanded', 'true');
  closeMobileMenu();
  syncBodyScrollLock();
}

function closeCartDrawer() {
  if (!cartDrawer || !cartBackdrop || !cartToggleBtn) return;
  cartDrawer.hidden = true;
  cartBackdrop.hidden = true;
  cartToggleBtn.setAttribute('aria-expanded', 'false');
  syncBodyScrollLock();
}

if (cartToggleBtn) cartToggleBtn.addEventListener('click', openCartDrawer);
if (mobileBarCartBtn) mobileBarCartBtn.addEventListener('click', openCartDrawer);
if (stickyCartBar) {
  stickyCartBar.addEventListener('click', () => {
    openCartDrawer();
  });
}
if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCartDrawer);
if (cartBackdrop) cartBackdrop.addEventListener('click', closeCartDrawer);
if (openCartFromFormBtn) openCartFromFormBtn.addEventListener('click', openCartDrawer);

if (cartItemsContainer) {
  cartItemsContainer.addEventListener('click', (e) => {
    const incBtn = e.target.closest('[data-cart-inc]');
    const decBtn = e.target.closest('[data-cart-dec]');
    const removeBtn = e.target.closest('[data-cart-remove]');

    if (incBtn) {
      updateCartItemQty(Number(incBtn.getAttribute('data-cart-inc')), 1);
    } else if (decBtn) {
      updateCartItemQty(Number(decBtn.getAttribute('data-cart-dec')), -1);
    } else if (removeBtn) {
      removeCartItem(Number(removeBtn.getAttribute('data-cart-remove')));
    }
  });
}

if (cartClearBtn) {
  cartClearBtn.addEventListener('click', () => {
    clearCart();
    showToast('تم إفراغ سلة المشتريات');
  });
}

if (cartTransferBtn) {
  cartTransferBtn.addEventListener('click', () => {
    reconcileCartWithLiveCatalog();
    if (cart.length > 0 && orderProductSelect && orderQtyInput) {
      const firstItem = cart[0];
      const firstProduct = productsById[firstItem.id];
      if (firstProduct && firstProduct.isAvailable) {
        orderProductSelect.value = firstProduct.orderValue || firstProduct.name;
        syncOrderVariantField(firstProduct, firstItem.variant);
      }
      orderQtyInput.value = String(getTotalCartQty());
    }
    updateOrderLiveReview();
    trackEvent('InitiateCheckout', { itemCount: getTotalCartQty() });
    closeCartDrawer();
    const orderSection = document.getElementById('order');
    if (orderSection) {
      orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast('تم نقل منتجات السلة إلى نموذج الطلب');
  });
}

/* ---------------- Upgraded Product Modal & Image Lightbox ---------------- */
function openProductModal(productId) {
  const product = productsById[productId];
  if (!product || !productModal) return;

  activeModalProductId = productId;
  modalQty = 1;
  const options = getProductOptionsList(product);
  selectedModalVariant = options.length > 0 ? options[0] : '';

  if (modalImg) {
    delete modalImg.dataset.fallbackApplied;
    modalImg.src = product.image;
    modalImg.alt = product.alt || product.name;
  }
  if (modalCategoryKicker) {
    modalCategoryKicker.textContent = product.categoryLabel;
  }
  if (modalTitle) {
    modalTitle.textContent = product.name;
  }
  if (modalDesc) {
    modalDesc.textContent = product.desc;
  }
  if (modalPriceCurrent) {
    modalPriceCurrent.textContent =
      typeof product.priceMad === 'number'
        ? `${formatMadPrice(product.priceMad)} درهم`
        : 'تواصل معنا لمعرفة الثمن';
  }
  if (modalPricePrev) {
    if (typeof product.previousPriceMad === 'number' && product.previousPriceMad > (product.priceMad || 0)) {
      modalPricePrev.textContent = `${formatMadPrice(product.previousPriceMad)} درهم`;
      modalPricePrev.hidden = false;
    } else {
      modalPricePrev.hidden = true;
    }
  }
  if (modalAvailability) {
    modalAvailability.classList.toggle('is-unavailable', !product.isAvailable);
    if (!product.isAvailable) {
      modalAvailability.textContent = 'غير متوفر حالياً';
      modalAvailability.hidden = false;
    } else if (product.availabilityStatus) {
      modalAvailability.textContent = product.availabilityStatus;
      modalAvailability.hidden = false;
    } else {
      modalAvailability.hidden = true;
    }
  }
  if (modalIngredientsBlock && modalIngredientsText) {
    if (product.ingredients) {
      modalIngredientsText.textContent = product.ingredients;
      modalIngredientsBlock.hidden = false;
    } else {
      modalIngredientsBlock.hidden = true;
    }
  }
  if (modalVariantsChips && modalVariantsNote) {
    if (options.length > 0) {
      modalVariantsNote.hidden = true;
      modalVariantsChips.innerHTML = options
        .map(
          (opt, idx) =>
            `<button type="button" class="variant-chip${idx === 0 ? ' is-selected' : ''}" data-variant-value="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`
        )
        .join('');
    } else {
      modalVariantsChips.innerHTML = '';
      modalVariantsNote.hidden = false;
    }
  }
  if (modalPackagingRef) {
    if (product.packagingRef && options.length === 0) {
      modalPackagingRef.textContent = product.packagingRef;
      modalPackagingRef.hidden = false;
    } else {
      modalPackagingRef.textContent = '';
      modalPackagingRef.hidden = true;
    }
  }

  if (modalQtyVal) modalQtyVal.textContent = '1';

  const isAvail = Boolean(product.isAvailable);
  if (modalAddToCartBtn) {
    modalAddToCartBtn.disabled = !isAvail;
    modalAddToCartBtn.textContent = isAvail ? 'أضف إلى السلة' : 'غير متوفر حالياً';
  }
  if (modalOrderNowBtn) {
    modalOrderNowBtn.disabled = !isAvail;
  }
  if (modalFillFormBtn) {
    modalFillFormBtn.disabled = !isAvail;
  }

  productModal.hidden = false;
  syncBodyScrollLock();

  trackEvent('ViewContent', {
    productId: product.id,
    productName: product.name,
    category: product.category,
  });
}

function closeProductModal() {
  if (!productModal) return;
  productModal.hidden = true;
  activeModalProductId = null;
  syncBodyScrollLock();
}

function openImageLightbox(src, alt) {
  if (!imageLightbox || !lightboxImg) return;
  delete lightboxImg.dataset.fallbackApplied;
  lightboxImg.src = src;
  lightboxImg.alt = alt || '';
  imageLightbox.hidden = false;
  syncBodyScrollLock();
}

function closeImageLightbox() {
  if (!imageLightbox) return;
  imageLightbox.hidden = true;
  syncBodyScrollLock();
}

if (productsGrid) {
  productsGrid.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-open-product]');
    if (openBtn) {
      e.stopPropagation();
      const id = openBtn.getAttribute('data-open-product');
      if (id) openProductModal(id);
      return;
    }
    const card = e.target.closest('.product-card:not(.product-card-skeleton)');
    if (card) {
      const id = card.getAttribute('data-product-id');
      if (id) openProductModal(id);
    }
  });
}

if (modalVariantsChips) {
  modalVariantsChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.variant-chip');
    if (!chip) return;
    selectedModalVariant = chip.getAttribute('data-variant-value') || '';
    modalVariantsChips.querySelectorAll('.variant-chip').forEach((el) => {
      el.classList.toggle('is-selected', el === chip);
    });
  });
}

if (modalZoomBtn && modalImg) {
  modalZoomBtn.addEventListener('click', () => {
    openImageLightbox(modalImg.src, modalImg.alt);
  });
}
if (lightboxCloseBtn) {
  lightboxCloseBtn.addEventListener('click', closeImageLightbox);
}
if (imageLightbox) {
  imageLightbox.addEventListener('click', (e) => {
    if (e.target === imageLightbox) closeImageLightbox();
  });
}

if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProductModal);
if (productModal) {
  productModal.addEventListener('click', (e) => {
    if (e.target === productModal) closeProductModal();
  });
}

if (modalQtyPlus) {
  modalQtyPlus.addEventListener('click', () => {
    modalQty = Math.min(999, modalQty + 1);
    if (modalQtyVal) modalQtyVal.textContent = String(modalQty);
  });
}

if (modalQtyMinus) {
  modalQtyMinus.addEventListener('click', () => {
    modalQty = Math.max(1, modalQty - 1);
    if (modalQtyVal) modalQtyVal.textContent = String(modalQty);
  });
}

if (modalAddToCartBtn) {
  modalAddToCartBtn.addEventListener('click', () => {
    if (!activeModalProductId) return;
    const product = productsById[activeModalProductId];
    if (!product || !product.isAvailable) {
      showToast('هذا المنتج غير متوفر حالياً');
      return;
    }
    addToCart(activeModalProductId, modalQty, selectedModalVariant);
    closeProductModal();
  });
}

if (modalOrderNowBtn) {
  modalOrderNowBtn.addEventListener('click', () => {
    if (!activeModalProductId) return;
    const product = productsById[activeModalProductId];
    if (!product) return;
    if (!product.isAvailable) {
      showToast('هذا المنتج غير متوفر حالياً');
      return;
    }

    const lines = [
      'السلام عليكم المزياني بيو، أريد الاستفسار والطلب بخصوص المنتج التالي:',
      '',
      `المنتج: ${product.name}`,
      selectedModalVariant ? `الحجم أو الوزن: ${selectedModalVariant}` : null,
      `الكمية المطلوبة: ${modalQty}`,
      typeof product.priceMad === 'number'
        ? `الثمن المعروض: ${formatMadPrice(product.priceMad)} درهم للوحدة`
        : 'يرجى تأكيد التوفر والثمن والتوصيل.',
      '',
      'شكراً لكم.',
    ].filter((line) => line !== null);

    trackEvent('WhatsAppClick', {
      source: 'product_modal',
      productId: product.id,
      productName: product.name,
      category: product.category,
    });

    const url = buildWhatsAppUrl(lines);
    closeProductModal();
    openExternalLink(url);
  });
}

if (modalFillFormBtn) {
  modalFillFormBtn.addEventListener('click', () => {
    if (!activeModalProductId) return;
    const product = productsById[activeModalProductId];
    if (!product || !product.isAvailable) {
      showToast('هذا المنتج غير متوفر حالياً');
      return;
    }
    if (orderProductSelect && orderQtyInput) {
      orderProductSelect.value = product.orderValue || product.name;
      syncOrderVariantField(product, selectedModalVariant);
      orderQtyInput.value = String(modalQty);
      updateOrderLiveReview();
    }
    closeProductModal();
    const orderSection = document.getElementById('order');
    if (orderSection) {
      orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}

/* ---------------- Suggested Packs (Event Delegation) & Wholesale CTAs ---------------- */
if (packsGrid) {
  packsGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.pack-cta-btn');
    if (!btn || btn.disabled) return;

    const packId = btn.getAttribute('data-pack-id');
    const packObj = catalogPacks.find((pk) => pk.id === packId);
    if (packObj && !packObj.isAvailable) {
      showToast('هذه الباقة غير متوفرة حالياً');
      return;
    }

    const packName = btn.getAttribute('data-pack-name') || 'باقة المزياني بيو';
    const packItems = btn.getAttribute('data-pack-items') || '';
    const lines = [
      'السلام عليكم المزياني بيو، أود الاستفسار عن الباقة التالية:',
      '',
      `الباقة: ${packName}`,
      packItems ? `المحتويات المقترحة: ${packItems}` : null,
      packObj && typeof packObj.priceMad === 'number'
        ? `الثمن المعروض: ${formatMadPrice(packObj.priceMad)} درهم`
        : 'المرجو إخباري بالثمن والتفاصيل المتوفرة.',
      '',
      'شكراً لكم.',
    ].filter((line) => line !== null);

    trackEvent('WhatsAppClick', { source: 'pack_card', packName });
    openExternalLink(buildWhatsAppUrl(lines));
  });
}

if (wholesaleInquiryBtn) {
  wholesaleInquiryBtn.addEventListener('click', () => {
    const lines = [
      'السلام عليكم المزياني بيو، أنا تاجر/صاحب محل وأرغب في الاستفسار عن أثمنة البيع بالجملة والكميات المتوفرة.',
    ];
    trackEvent('WholesaleInquiry', { source: 'wholesale_section' });
    trackEvent('WhatsAppClick', { source: 'wholesale_section' });
    openExternalLink(buildWhatsAppUrl(lines));
  });
}

/* ---------------- Verified Reviews Renderer (Hidden Unless Non-Empty) ---------------- */
function renderVerifiedReviews() {
  if (!reviewsSection || !reviewsCarousel) return;
  if (!Array.isArray(VERIFIED_REVIEWS) || VERIFIED_REVIEWS.length === 0) {
    reviewsSection.hidden = true;
    return;
  }

  reviewsCarousel.innerHTML = VERIFIED_REVIEWS.map(
    (review) => `
      <article class="review-card">
        <p class="review-quote">${escapeHtml(review.text)}</p>
        <div class="review-author">${escapeHtml(review.author)}</div>
      </article>
    `
  ).join('');
  reviewsSection.hidden = false;
}

/* ---------------- FAQ Accordion ---------------- */
if (faqAccordion) {
  faqAccordion.addEventListener('click', (e) => {
    const trigger = e.target.closest('.faq-trigger');
    if (!trigger) return;

    const item = trigger.closest('.faq-item');
    const panelId = trigger.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!item || !panel) return;

    const isOpen = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!isOpen));
    item.classList.toggle('is-open', !isOpen);
    panel.hidden = isOpen;
  });
}

/* ---------------- Privacy Modal & Analytics Consent ---------------- */
function openPrivacyModal() {
  if (!privacyModal) return;
  if (consentAnalyticsToggle) {
    consentAnalyticsToggle.checked = hasUserConsent();
  }
  privacyModal.hidden = false;
  syncBodyScrollLock();
}

function closePrivacyModal() {
  if (!privacyModal) return;
  privacyModal.hidden = true;
  syncBodyScrollLock();
}

if (openPrivacyBtn) openPrivacyBtn.addEventListener('click', openPrivacyModal);
if (privacyCloseBtn) privacyCloseBtn.addEventListener('click', closePrivacyModal);
if (privacyModal) {
  privacyModal.addEventListener('click', (e) => {
    if (e.target === privacyModal) closePrivacyModal();
  });
}
if (consentAnalyticsToggle) {
  consentAnalyticsToggle.addEventListener('change', () => {
    setUserConsent(consentAnalyticsToggle.checked);
    showToast(
      consentAnalyticsToggle.checked
        ? 'تم حفظ تفضيلك بخصوص التحليلات الاختيارية'
        : 'تم تعطيل التحليلات الاختيارية'
    );
  });
}

/* ---------------- Global Escape Key Handler ---------------- */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (imageLightbox && !imageLightbox.hidden) {
      closeImageLightbox();
      return;
    }
    if (privacyModal && !privacyModal.hidden) {
      closePrivacyModal();
      return;
    }
    closeProductModal();
    closeCartDrawer();
    closeMobileMenu();
  }
});

/* ---------------- Order Form Variant, Quantity, City & Live Review ---------------- */
function findProductByOrderValue(val) {
  return catalogProducts.find((p) => (p.orderValue || p.name) === val || p.name === val) || null;
}

function syncOrderVariantField(product, preferredVariant = '') {
  if (!orderVariantWrap || !orderVariantSelect) return;
  const options = getProductOptionsList(product);
  if (!product || options.length === 0) {
    orderVariantWrap.hidden = true;
    orderVariantSelect.innerHTML = '<option value="">حسب التوفر (يؤكد عبر واتساب)</option>';
    orderVariantSelect.value = '';
    return;
  }

  orderVariantSelect.innerHTML = [
    '<option value="">حسب التوفر (يؤكد عبر واتساب)</option>',
    ...options.map((opt) => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`),
  ].join('');
  orderVariantWrap.hidden = false;
  orderVariantSelect.value = preferredVariant && options.includes(preferredVariant) ? preferredVariant : '';
}

function updateOrderLiveReview() {
  if (!orderLiveReview || !orderLiveReviewBody) return;
  const activeCart = getActiveCartItems();

  const selectedProductVal = orderProductSelect ? orderProductSelect.value.trim() : '';
  const selectedVariantVal =
    orderVariantWrap && !orderVariantWrap.hidden && orderVariantSelect
      ? orderVariantSelect.value.trim()
      : '';
  const qty = orderQtyInput ? Math.max(1, parseInt(orderQtyInput.value, 10) || 1) : 1;
  const selectedCity = customerCitySelect ? customerCitySelect.value.trim() : '';
  const customCity = customCityInput ? customCityInput.value.trim() : '';
  const finalCity = selectedCity === 'مدينة أخرى' ? customCity : selectedCity;

  const lines = [];
  if (activeCart.length > 0) {
    const cartSummary = activeCart
      .map((item) => {
        const p = productsById[item.id];
        return `${p.name}${item.variant ? ` (${item.variant})` : ''} × ${item.qty}`;
      })
      .join('، ');
    lines.push(`<strong>منتجات السلة:</strong> ${escapeHtml(cartSummary)}`);
  }

  if (selectedProductVal) {
    const variantSuffix = selectedVariantVal ? ` — ${escapeHtml(selectedVariantVal)}` : '';
    lines.push(`<strong>الاختيار الحالي:</strong> ${escapeHtml(selectedProductVal)}${variantSuffix} (الكمية: ${qty})`);
  }

  if (finalCity) {
    lines.push(`<strong>المدينة:</strong> ${escapeHtml(finalCity)}`);
  }

  const totalConfirmed = getCartConfirmedTotalMad();
  if (activeCart.length > 0 && totalConfirmed !== null) {
    lines.push(`<strong>المجموع المؤكد:</strong> ${formatMadPrice(totalConfirmed)} درهم`);
  }

  if (lines.length === 0) {
    orderLiveReview.hidden = true;
    orderLiveReviewBody.innerHTML = '';
    return;
  }

  orderLiveReviewBody.innerHTML = lines.join('<br />');
  orderLiveReview.hidden = false;
}

if (orderProductSelect) {
  orderProductSelect.addEventListener('change', () => {
    const product = findProductByOrderValue(orderProductSelect.value);
    syncOrderVariantField(product);
    updateOrderLiveReview();
  });
}

if (orderVariantSelect) {
  orderVariantSelect.addEventListener('change', updateOrderLiveReview);
}

if (qtyPlusBtn && orderQtyInput) {
  qtyPlusBtn.addEventListener('click', () => {
    const current = Math.max(1, parseInt(orderQtyInput.value, 10) || 1);
    orderQtyInput.value = String(Math.min(999, current + 1));
    updateOrderLiveReview();
  });
}

if (qtyMinusBtn && orderQtyInput) {
  qtyMinusBtn.addEventListener('click', () => {
    const current = Math.max(1, parseInt(orderQtyInput.value, 10) || 1);
    orderQtyInput.value = String(Math.max(1, current - 1));
    updateOrderLiveReview();
  });
}

if (customerCitySelect && customCityWrap && customCityInput) {
  customerCitySelect.addEventListener('change', () => {
    if (customerCitySelect.value === 'مدينة أخرى') {
      customCityWrap.hidden = false;
      customCityInput.focus();
    } else {
      customCityWrap.hidden = true;
      customCityInput.value = '';
    }
    updateOrderLiveReview();
  });
  customCityInput.addEventListener('input', updateOrderLiveReview);
}

/* ---------------- Order Validation & Structured WhatsApp Message ---------------- */
function normalizeMoroccanPhone(raw) {
  return raw.replace(/[\s\-().]/g, '');
}

function isValidMoroccanMobile(phone) {
  const clean = normalizeMoroccanPhone(phone);
  return /^(?:0|\+?212|00212)[5-7]\d{8}$/.test(clean);
}

function showFormError(message) {
  if (!formErrorEl) return;
  formErrorEl.textContent = message;
  formErrorEl.hidden = false;
}

function clearFormError() {
  if (!formErrorEl) return;
  formErrorEl.textContent = '';
  formErrorEl.hidden = true;
}

if (orderForm) {
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormError();
    if (whatsappReadyBox) whatsappReadyBox.hidden = true;

    const fullName = customerNameInput ? customerNameInput.value.trim() : '';
    const rawPhone = customerPhoneInput ? customerPhoneInput.value.trim() : '';
    const selectedCity = customerCitySelect ? customerCitySelect.value.trim() : '';
    const customCity = customCityInput ? customCityInput.value.trim() : '';
    const finalCity = selectedCity === 'مدينة أخرى' ? customCity : selectedCity;
    const selectedProduct = orderProductSelect ? orderProductSelect.value.trim() : '';
    const selectedVariant =
      orderVariantWrap && !orderVariantWrap.hidden && orderVariantSelect
        ? orderVariantSelect.value.trim()
        : '';
    const qty = orderQtyInput ? Math.max(1, parseInt(orderQtyInput.value, 10) || 1) : 1;
    const address = customerAddressInput ? customerAddressInput.value.trim() : '';
    const notes = orderNotesInput ? orderNotesInput.value.trim() : '';

    reconcileCartWithLiveCatalog();

    if (!fullName || fullName.length < 2) {
      showFormError('المرجو إدخال الاسم الكامل بشكل صحيح.');
      if (customerNameInput) customerNameInput.focus();
      return;
    }

    if (!rawPhone || !isValidMoroccanMobile(rawPhone)) {
      showFormError('المرجو إدخال رقم هاتف مغربي صحيح (مثال: 0666634676 أو +212666634676).');
      if (customerPhoneInput) customerPhoneInput.focus();
      return;
    }

    if (!selectedProduct && cart.length === 0) {
      showFormError('المرجو اختيار المنتج المطلوب أو إضافة منتجات إلى السلة.');
      if (orderProductSelect) orderProductSelect.focus();
      return;
    }

    const selectedObj = findProductByOrderValue(selectedProduct);
    if (selectedObj && !selectedObj.isAvailable) {
      showFormError('المنتج المختار غير متوفر حالياً. يرجى اختيار منتج متوفر.');
      if (orderProductSelect) orderProductSelect.focus();
      return;
    }

    if (!finalCity) {
      showFormError('المرجو اختيار أو كتابة مدينتك.');
      if (selectedCity === 'مدينة أخرى' && customCityInput) {
        customCityInput.focus();
      } else if (customerCitySelect) {
        customerCitySelect.focus();
      }
      return;
    }

    let productSummary = selectedProduct;
    if (cart.length > 0) {
      const cartText = cart
        .map((item) => {
          const p = productsById[item.id];
          const v = item.variant ? ` - ${item.variant}` : '';
          return `${p.name}${v} (الكمية: ${item.qty})`;
        })
        .join(' | ');

      const formProductAlreadyInCart =
        selectedProduct &&
        cart.some((item) => {
          const p = productsById[item.id];
          return (p.orderValue || p.name) === selectedProduct || p.name === selectedProduct;
        });

      if (selectedProduct && !formProductAlreadyInCart) {
        const extraVariant = selectedVariant ? ` - ${selectedVariant}` : '';
        productSummary = `${cartText} + ${selectedProduct}${extraVariant} (الكمية: ${qty})`;
      } else {
        productSummary = cartText;
      }
    }

    const totalConfirmedMad = getCartConfirmedTotalMad();
    const messageLines = [
      'السلام عليكم المزياني بيو، أود طلب المنتجات التالية لتأكيد التوفر والثمن:',
      '',
      `المنتج: ${productSummary}`,
      selectedVariant && cart.length === 0 ? `الحجم / الوزن: ${selectedVariant}` : null,
      cart.length === 0 ? `الكمية: ${qty}` : null,
      totalConfirmedMad !== null ? `المجموع المؤكد: ${formatMadPrice(totalConfirmedMad)} درهم` : null,
      `الاسم الكامل: ${fullName}`,
      `رقم الهاتف: ${normalizeMoroccanPhone(rawPhone)}`,
      `المدينة: ${finalCity}`,
      address ? `العنوان: ${address}` : null,
      notes ? `ملاحظات إضافية: ${notes}` : null,
      '',
      'في انتظار تأكيدكم، شكراً لكم.',
    ].filter((line) => line !== null);

    const whatsappUrl = buildWhatsAppUrl(messageLines);

    if (whatsappDirectLink && whatsappReadyBox) {
      whatsappDirectLink.href = whatsappUrl;
      whatsappReadyBox.hidden = false;
    }

    trackEvent('WhatsAppClick', {
      source: 'order_form',
      productId: selectedObj ? selectedObj.id : undefined,
      productName: selectedObj ? selectedObj.name : undefined,
      category: selectedObj ? selectedObj.category : undefined,
    });

    openExternalLink(whatsappUrl);
  });
}

/* ---------------- Track Direct WhatsApp & Phone Clicks ---------------- */
document.querySelectorAll('[data-track-wa]').forEach((el) => {
  el.addEventListener('click', () => {
    trackEvent('WhatsAppClick', { source: el.getAttribute('data-track-wa') || 'link' });
  });
});

document.querySelectorAll('[data-track-phone]').forEach((el) => {
  el.addEventListener('click', () => {
    trackEvent('PhoneClick', { source: el.getAttribute('data-track-phone') || 'link' });
  });
});

/* ---------------- Scroll Reveal Animations ---------------- */
function initRevealAnimations() {
  const revealEls = document.querySelectorAll('.reveal-on-scroll');
  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
  );

  revealEls.forEach((el) => observer.observe(el));
}

/* ---------------- Optional Deep-Link Query Support ---------------- */
let initialUrlHandled = false;

function applyInitialUrlSelection() {
  if (initialUrlHandled) return;
  try {
    const params = new URLSearchParams(window.location.search);
    const catParam = (params.get('category') || '').trim();
    if (catParam && catalogCategories.some((c) => c.slug === catParam)) {
      activeCategory = catParam;
      isAllCategoryExpanded = false;
    }
  } catch {
    // Ignore malformed query strings
  }
}

function openInitialProductFromUrl() {
  if (initialUrlHandled) return;
  initialUrlHandled = true;
  try {
    const params = new URLSearchParams(window.location.search);
    const prodParam = (params.get('product') || '').trim();
    if (prodParam && productsById[prodParam]) {
      openProductModal(prodParam);
    }
  } catch {
    // Ignore malformed query strings
  }
}

/* ---------------- Live Supabase Sync Boot ---------------- */
async function syncStorefrontFromSupabase({ showSkeleton = false } = {}) {
  if (showSkeleton) {
    renderLoadingSkeletons();
  }

  try {
    const data = await fetchPublicStorefrontData();

    catalogCategories = data.categories;
    catalogProducts = data.products;
    catalogPacks = data.packs;
    productsById = Object.fromEntries(catalogProducts.map((item) => [item.id, item]));
    hasCatalogLoaded = true;
    isSyncLoading = false;
    syncErrorMessage = '';

    if (catalogErrorState) catalogErrorState.hidden = true;
    if (packsErrorState) packsErrorState.hidden = true;

    applyStoreSettings(data.settings);
    reconcileCartWithLiveCatalog();
    applyInitialUrlSelection();
    renderCategoryTabs();
    syncCatalogAndDropdownFromLiveData();
    applyCatalogFilters();
    renderDynamicPacks();
    renderCart();
    updateOrderLiveReview();
    openInitialProductFromUrl();
  } catch (err) {
    hasCatalogLoaded = false;
    catalogCategories = [];
    catalogProducts = [];
    catalogPacks = [];
    productsById = {};
    const msg =
      err instanceof Error && err.message && !err.message.toLowerCase().includes('fetch')
        ? 'تعذر تحميل بيانات المنتجات من الخادم. يرجى المحاولة مجدداً.'
        : 'تعذر الاتصال بالخادم لتحميل المنتجات. تحقق من اتصال الإنترنت ثم أعد المحاولة.';
    renderSyncErrorState(msg);
  }
}

if (catalogRetryBtn) {
  catalogRetryBtn.addEventListener('click', () => {
    syncStorefrontFromSupabase({ showSkeleton: true });
  });
}

if (packsRetryBtn) {
  packsRetryBtn.addEventListener('click', () => {
    syncStorefrontFromSupabase({ showSkeleton: true });
  });
}

/* ---------------- Initialize ---------------- */
createIcons({ icons: { ShieldUser, ShoppingBasket } });
renderVerifiedReviews();
initRevealAnimations();
initTrackingIfAllowed();
syncStorefrontFromSupabase({ showSkeleton: true });
