/* =========================================================
   ELMEZYANY BIO | المزياني بيو
   Vanilla JavaScript — Cart, Product Modal, Menu & WhatsApp Order
   ========================================================= */

const WHATSAPP_NUMBER = '212666634676';
const CART_STORAGE_KEY = 'elmezyany_bio_cart_v1';

const PRODUCTS = {
  honey: {
    id: 'honey',
    name: 'العسل الحر',
    desc: 'عسل حر طبيعي.',
    image: './assets/images/product-honey.webp',
  },
  'olive-oil': {
    id: 'olive-oil',
    name: 'زيت الزيتون',
    desc: 'زيت زيتون بلدي.',
    image: './assets/images/product-olive-oil.webp',
  },
  'argan-oil': {
    id: 'argan-oil',
    name: 'زيت الأركان',
    desc: 'زيت أركان طبيعي.',
    image: './assets/images/product-argan-oil.webp',
  },
  dates: {
    id: 'dates',
    name: 'التمور',
    desc: 'تمور فاخرة ومنتجات طبيعية أخرى.',
    image: './assets/images/product-dates.webp',
  },
  'testosterone-mix': {
    id: 'testosterone-mix',
    name: 'خلطة التستوستيرون',
    desc: 'خلطة طبيعية مميزة بمكونات مختارة بعناية.',
    image: './assets/images/product-testosterone.webp',
  },
  'herbal-digestive': {
    id: 'herbal-digestive',
    name: 'خلطة بومزوي',
    orderValue: 'خلطة بومزوي - مكمل عشبي طبيعي',
    desc: 'مكمل طبيعي بمكونات نباتية مختارة.',
    image: './assets/images/product-digestive.webp',
  },
  'amlou-almond': {
    id: 'amlou-almond',
    name: 'أملو باللوز',
    desc: 'أملو باللوز 100% طبيعي بمذاق أصيل.',
    image: './assets/images/product-amlou.webp',
  },
  'honey-nuts': {
    id: 'honey-nuts',
    name: 'مكسرات بالعسل',
    desc: 'مزيج طبيعي من العسل والمكسرات المختارة.',
    image: './assets/images/product-honey-nuts.webp',
  },
  'natural-supplement': {
    id: 'natural-supplement',
    name: 'مكمل غذائي طبيعي',
    desc: 'مكمل غذائي طبيعي لدعم النشاط والحيوية.',
    image: './assets/images/product-supplement.webp',
  },
};

/* ---------------- State ---------------- */
let cart = loadCart();
let activeModalProductId = null;
let modalQty = 1;
let toastTimer = null;

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && item.id && PRODUCTS[item.id] && Number(item.qty) > 0)
      : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage quota or private mode fallback
  }
}

/* ---------------- DOM Elements ---------------- */
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

const cartToggleBtn = document.getElementById('cart-toggle-btn');
const cartBadge = document.getElementById('cart-badge');
const cartDrawer = document.getElementById('cart-drawer');
const cartBackdrop = document.getElementById('cart-backdrop');
const cartCloseBtn = document.getElementById('cart-close-btn');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartDrawerFooter = document.getElementById('cart-drawer-footer');
const cartTotalQtyEl = document.getElementById('cart-total-qty');
const cartTransferBtn = document.getElementById('cart-transfer-btn');
const cartClearBtn = document.getElementById('cart-clear-btn');

const productModal = document.getElementById('product-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalImg = document.getElementById('modal-product-img');
const modalTitle = document.getElementById('modal-product-title');
const modalDesc = document.getElementById('modal-product-desc');
const modalQtyVal = document.getElementById('modal-qty-val');
const modalQtyPlus = document.getElementById('modal-qty-plus');
const modalQtyMinus = document.getElementById('modal-qty-minus');
const modalAddToCartBtn = document.getElementById('modal-add-to-cart');
const modalOrderNowBtn = document.getElementById('modal-order-now');

const orderForm = document.getElementById('whatsapp-order-form');
const customerNameInput = document.getElementById('customer-name');
const customerPhoneInput = document.getElementById('customer-phone');
const orderProductSelect = document.getElementById('order-product');
const customerCitySelect = document.getElementById('customer-city');
const customCityWrap = document.getElementById('custom-city-wrap');
const customCityInput = document.getElementById('custom-city-input');
const orderQtyInput = document.getElementById('order-qty');
const qtyPlusBtn = document.getElementById('qty-plus');
const qtyMinusBtn = document.getElementById('qty-minus');
const orderNotesInput = document.getElementById('order-notes');
const formErrorEl = document.getElementById('form-error');
const whatsappReadyBox = document.getElementById('whatsapp-ready-box');
const whatsappDirectLink = document.getElementById('whatsapp-direct-link');

const orderCartSummary = document.getElementById('order-cart-summary');
const orderCartList = document.getElementById('order-cart-list');
const openCartFromFormBtn = document.getElementById('open-cart-from-form');
const toastBanner = document.getElementById('toast-banner');

/* ---------------- Toast Helper ---------------- */
function showToast(message) {
  if (!toastBanner) return;
  toastBanner.textContent = message;
  toastBanner.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastBanner.hidden = true;
  }, 2600);
}

/* ---------------- Smooth Scrolling & Mobile Menu ---------------- */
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
  link.addEventListener('click', () => {
    closeMobileMenu();
  });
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

/* ---------------- Shopping Cart Logic ---------------- */
function getTotalCartQty() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function addToCart(productId, qty = 1) {
  if (!PRODUCTS[productId]) return;
  const amount = Math.max(1, Number(qty) || 1);
  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += amount;
  } else {
    cart.push({ id: productId, qty: amount });
  }
  saveCart();
  renderCart();
  showToast(`تمت إضافة "${PRODUCTS[productId].name}" إلى السلة`);
}

function updateCartItemQty(productId, delta) {
  const idx = cart.findIndex((item) => item.id === productId);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) {
    cart.splice(idx, 1);
  }
  saveCart();
  renderCart();
}

function removeCartItem(productId) {
  cart = cart.filter((item) => item.id !== productId);
  saveCart();
  renderCart();
}

function clearCart() {
  cart = [];
  saveCart();
  renderCart();
}

function renderCart() {
  const totalQty = getTotalCartQty();
  if (cartBadge) {
    cartBadge.textContent = String(totalQty);
  }
  if (cartTotalQtyEl) {
    cartTotalQtyEl.textContent = String(totalQty);
  }

  // Update Order Form Cart Summary
  if (orderCartSummary && orderCartList) {
    if (cart.length === 0) {
      orderCartSummary.hidden = true;
      orderCartList.innerHTML = '';
    } else {
      orderCartSummary.hidden = false;
      orderCartList.innerHTML = cart
        .map((item) => {
          const p = PRODUCTS[item.id];
          return `<li>${p.name} × ${item.qty}</li>`;
        })
        .join('');
    }
  }

  // Render Drawer Body
  if (!cartItemsContainer || !cartDrawerFooter) return;
  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        سلة المشتريات فارغة حالياً.<br />
        اختر منتجاتك الطبيعية لإضافتها إلى الطلب.
      </div>
    `;
    cartDrawerFooter.hidden = true;
    return;
  }

  cartDrawerFooter.hidden = false;
  cartItemsContainer.innerHTML = cart
    .map((item) => {
      const p = PRODUCTS[item.id];
      return `
        <div class="cart-item-row" data-cart-id="${p.id}">
          <img src="${p.image}" alt="${p.name}" class="cart-item-img" referrerpolicy="no-referrer" />
          <div class="cart-item-info">
            <div class="cart-item-name">${p.name}</div>
            <div class="cart-item-sub">${p.desc}</div>
            <div class="cart-item-controls">
              <button type="button" class="cart-mini-btn" data-cart-inc="${p.id}" aria-label="زيادة كمية ${p.name}">+</button>
              <span class="cart-item-qty tabular-nums">${item.qty}</span>
              <button type="button" class="cart-mini-btn" data-cart-dec="${p.id}" aria-label="إنقاص كمية ${p.name}">−</button>
            </div>
          </div>
          <button type="button" class="cart-remove-btn" data-cart-remove="${p.id}" aria-label="حذف ${p.name}">×</button>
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
}

function closeCartDrawer() {
  if (!cartDrawer || !cartBackdrop || !cartToggleBtn) return;
  cartDrawer.hidden = true;
  cartBackdrop.hidden = true;
  cartToggleBtn.setAttribute('aria-expanded', 'false');
}

if (cartToggleBtn) {
  cartToggleBtn.addEventListener('click', openCartDrawer);
}
if (cartCloseBtn) {
  cartCloseBtn.addEventListener('click', closeCartDrawer);
}
if (cartBackdrop) {
  cartBackdrop.addEventListener('click', closeCartDrawer);
}
if (openCartFromFormBtn) {
  openCartFromFormBtn.addEventListener('click', openCartDrawer);
}

if (cartItemsContainer) {
  cartItemsContainer.addEventListener('click', (e) => {
    const incBtn = e.target.closest('[data-cart-inc]');
    const decBtn = e.target.closest('[data-cart-dec]');
    const removeBtn = e.target.closest('[data-cart-remove]');

    if (incBtn) {
      updateCartItemQty(incBtn.getAttribute('data-cart-inc'), 1);
    } else if (decBtn) {
      updateCartItemQty(decBtn.getAttribute('data-cart-dec'), -1);
    } else if (removeBtn) {
      removeCartItem(removeBtn.getAttribute('data-cart-remove'));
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
    if (cart.length > 0 && orderProductSelect && orderQtyInput) {
      const firstProduct = PRODUCTS[cart[0].id];
      if (firstProduct) {
        orderProductSelect.value = firstProduct.orderValue || firstProduct.name;
      }
      orderQtyInput.value = String(getTotalCartQty());
    }
    closeCartDrawer();
    const orderSection = document.getElementById('order');
    if (orderSection) {
      orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast('تم نقل منتجات السلة إلى نموذج الطلب');
  });
}

/* ---------------- Product Modal Logic ---------------- */
function openProductModal(productId) {
  const product = PRODUCTS[productId];
  if (!product || !productModal) return;

  activeModalProductId = productId;
  modalQty = 1;
  if (modalImg) {
    modalImg.src = product.image;
    modalImg.alt = product.name;
  }
  if (modalTitle) modalTitle.textContent = product.name;
  if (modalDesc) modalDesc.textContent = product.desc;
  if (modalQtyVal) modalQtyVal.textContent = '1';
  if (orderProductSelect) {
    orderProductSelect.value = product.orderValue || product.name;
  }

  productModal.hidden = false;
}

function closeProductModal() {
  if (!productModal) return;
  productModal.hidden = true;
  activeModalProductId = null;
}

document.querySelectorAll('.product-card').forEach((card) => {
  card.addEventListener('click', () => {
    const id = card.getAttribute('data-product-id');
    if (id) openProductModal(id);
  });
});

document.querySelectorAll('[data-open-product]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const id = btn.getAttribute('data-open-product');
    if (id) openProductModal(id);
  });
});

if (modalCloseBtn) {
  modalCloseBtn.addEventListener('click', closeProductModal);
}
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
    addToCart(activeModalProductId, modalQty);
    closeProductModal();
  });
}

if (modalOrderNowBtn) {
  modalOrderNowBtn.addEventListener('click', () => {
    if (!activeModalProductId) return;
    const product = PRODUCTS[activeModalProductId];
    if (product && orderProductSelect && orderQtyInput) {
      orderProductSelect.value = product.orderValue || product.name;
      orderQtyInput.value = String(modalQty);
    }
    closeProductModal();
    const orderSection = document.getElementById('order');
    if (orderSection) {
      orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}

/* ---------------- Escape Key Handler ---------------- */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProductModal();
    closeCartDrawer();
    closeMobileMenu();
  }
});

/* ---------------- Order Form Quantity & City ---------------- */
if (qtyPlusBtn && orderQtyInput) {
  qtyPlusBtn.addEventListener('click', () => {
    const current = Math.max(1, parseInt(orderQtyInput.value, 10) || 1);
    orderQtyInput.value = String(Math.min(999, current + 1));
  });
}

if (qtyMinusBtn && orderQtyInput) {
  qtyMinusBtn.addEventListener('click', () => {
    const current = Math.max(1, parseInt(orderQtyInput.value, 10) || 1);
    orderQtyInput.value = String(Math.max(1, current - 1));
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
  });
}

/* ---------------- Order Validation & WhatsApp Redirect ---------------- */
function normalizeMoroccanPhone(raw) {
  return raw.replace(/[\s\-().]/g, '');
}

function isValidMoroccanMobile(phone) {
  const clean = normalizeMoroccanPhone(phone);
  return /^(?:0|\+?212)[5-7]\d{8}$/.test(clean);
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
    const qty = orderQtyInput ? Math.max(1, parseInt(orderQtyInput.value, 10) || 1) : 1;
    const notes = orderNotesInput ? orderNotesInput.value.trim() : '';

    if (!fullName || fullName.length < 2) {
      showFormError('المرجو إدخال الاسم الكامل بشكل صحيح.');
      if (customerNameInput) customerNameInput.focus();
      return;
    }

    if (!rawPhone || !isValidMoroccanMobile(rawPhone)) {
      showFormError('المرجو إدخال رقم هاتف مغربي صحيح (مثال: 0666634676).');
      if (customerPhoneInput) customerPhoneInput.focus();
      return;
    }

    if (!selectedProduct && cart.length === 0) {
      showFormError('المرجو اختيار المنتج المطلوب.');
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
      const cartText = cart.map((item) => `${PRODUCTS[item.id].name} (${item.qty})`).join('، ');
      if (
        selectedProduct &&
        !cart.some((item) => (PRODUCTS[item.id].orderValue || PRODUCTS[item.id].name) === selectedProduct)
      ) {
        productSummary = `${selectedProduct} + السلة: ${cartText}`;
      } else {
        productSummary = cartText;
      }
    }

    const displayNotes = notes || 'لا توجد ملاحظات إضافية';

    const messageLines = [
      'السلام عليكم المزياني بيو، أريد تقديم طلب جديد.',
      '',
      `الاسم الكامل: ${fullName}`,
      `رقم الهاتف: ${normalizeMoroccanPhone(rawPhone)}`,
      `المدينة: ${finalCity}`,
      `المنتج: ${productSummary}`,
      `الكمية: ${qty}`,
      `العنوان والملاحظات: ${displayNotes}`,
      '',
      'شكراً لكم.',
    ];

    const encodedMessage = encodeURIComponent(messageLines.join('\n'));
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;

    if (whatsappDirectLink && whatsappReadyBox) {
      whatsappDirectLink.href = whatsappUrl;
      whatsappReadyBox.hidden = false;
    }

    // Trigger anchor click (safer than window.open in embedded contexts)
    const tempLink = document.createElement('a');
    tempLink.href = whatsappUrl;
    tempLink.target = '_blank';
    tempLink.rel = 'noopener noreferrer';
    document.body.appendChild(tempLink);
    tempLink.click();
    tempLink.remove();
  });
}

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

/* ---------------- Initialize ---------------- */
renderCart();
initRevealAnimations();
