/* ============================================================
   ShiZone — script.js
   Cart · Slider · Mobile Menu · Smooth Scroll · Toast
   ============================================================ */

'use strict';

/* ── Helpers ───────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ── Cart (localStorage) ────────────────────────────────────── */
const CART_KEY = 'shizone_cart';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

function updateCartBadge() {
  const badges = $$('.cart-badge');
  const count = getCartCount();
  badges.forEach(b => { b.textContent = count; b.style.display = count > 0 ? 'flex' : 'none'; });
}

function addToCart(id, name, price, category) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx > -1) {
    cart[idx].qty += 1;
  } else {
    cart.push({ id, name, price, category, qty: 1 });
  }
  saveCart(cart);
  updateCartBadge();
  showToast(`"${name}" added to cart`);
}

function removeFromCart(id) {
  const cart = getCart().filter(i => i.id !== id);
  saveCart(cart);
  updateCartBadge();
}

function updateQty(id, delta) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx < 0) return;
  cart[idx].qty = Math.max(1, cart[idx].qty + delta);
  saveCart(cart);
  renderCart();
  updateCartBadge();
}

/* ── Toast Notification ─────────────────────────────────────── */
function showToast(msg) {
  let toast = $('#shizone-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'shizone-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ── Add-to-Cart Buttons (Index / Shop pages) ───────────────── */
function bindAddToCartButtons() {
  $$('.btn-cart').forEach(btn => {
    btn.addEventListener('click', function () {
      const card = this.closest('.product-card');
      const id = card?.dataset.id || 'prod-' + Math.random().toString(36).slice(2, 7);
      const name = card?.dataset.name || 'ShiZone Product';
      const price = parseFloat(card?.dataset.price || '0');
      const category = card?.dataset.category || '';

      addToCart(id, name, price, category);

      this.classList.add('added');
      const origHTML = this.innerHTML;
      this.innerHTML = `<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg> Added`;
      setTimeout(() => { this.innerHTML = origHTML; this.classList.remove('added'); }, 1800);
    });
  });
}

/* ── Cart Page Renderer ─────────────────────────────────────── */
function renderCart() {
  const tbody = $('#cart-tbody');
  const emptyEl = $('#cart-empty');
  const tableEl = $('#cart-table-wrap');
  const subtotEl = $('#cart-subtotal');
  const totalEl = $('#cart-total');
  const countEl = $('#cart-item-count');

  if (!tbody) return;

  const cart = getCart();

  if (cart.length === 0) {
    if (emptyEl) emptyEl.style.display = 'block';
    if (tableEl) tableEl.style.display = 'none';
    if (subtotEl) subtotEl.textContent = '₹0.00';
    if (totalEl) totalEl.textContent = '₹0.00';
    if (countEl) countEl.textContent = '(0 items)';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (tableEl) tableEl.style.display = 'block';

  let subtotal = 0;
  tbody.innerHTML = cart.map(item => {
    const lineTotal = item.price * item.qty;
    subtotal += lineTotal;
    const icon = categoryIcon(item.category);
    return `
    <tr data-id="${item.id}">
      <td>
        <div class="cart-product-info">
          <div class="cart-thumb">${icon}</div>
          <div>
            <div class="cart-product-name">${escHtml(item.name)}</div>
            <div class="cart-product-meta">${escHtml(item.category)}</div>
          </div>
        </div>
      </td>
      <td>₹${item.price.toFixed(2)}</td>
      <td>
        <div class="qty-control">
          <button class="qty-btn" onclick="updateQty('${item.id}',-1)">−</button>
          <input class="qty-input" type="number" value="${item.qty}" min="1"
            onchange="setQty('${item.id}', this.value)">
          <button class="qty-btn" onclick="updateQty('${item.id}',1)">+</button>
        </div>
      </td>
      <td>₹${lineTotal.toFixed(2)}</td>
      <td>
        <button class="remove-btn" onclick="removeItem('${item.id}')">
          <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          Remove
        </button>
      </td>
    </tr>`;
  }).join('');

  const shipping = subtotal > 999 ? 0 : 99;
  const total = subtotal + shipping;

  if (subtotEl) subtotEl.textContent = `₹${subtotal.toFixed(2)}`;
  if (totalEl) totalEl.textContent = `₹${total.toFixed(2)}`;
  if (countEl) countEl.textContent = `(${cart.length} item${cart.length > 1 ? 's' : ''})`;

  const shipEl = $('#cart-shipping');
  if (shipEl) shipEl.textContent = shipping === 0 ? 'FREE' : `₹${shipping.toFixed(2)}`;
}

function removeItem(id) { removeFromCart(id); renderCart(); }

function setQty(id, val) {
  const qty = Math.max(1, parseInt(val, 10) || 1);
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id);
  if (idx > -1) { cart[idx].qty = qty; saveCart(cart); updateCartBadge(); renderCart(); }
}

function categoryIcon(cat) {
  const c = (cat || '').toLowerCase();
  if (c.includes('men')) return '👔';
  if (c.includes('women')) return '👗';
  if (c.includes('kid')) return '🧒';
  if (c.includes('baby')) return '🍼';
  return '🛍️';
}

function escHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ── Coupon (demo) ──────────────────────────────────────────── */
function applyCoupon() {
  const inp = $('#coupon-input');
  if (!inp) return;
  const code = inp.value.trim().toUpperCase();
  if (code === 'SHIZONE10') {
    showToast('Coupon applied! 10% off 🎉');
  } else {
    showToast('Invalid coupon code.');
  }
}

/* ── Testimonial Slider ─────────────────────────────────────── */
function initTestimonialSlider() {
  const slider = $('#testi-slider');
  const dots = $$('.testi-dot');
  if (!slider || dots.length === 0) return;

  let current = 0;
  const total = dots.length;

  function goTo(idx) {
    current = (idx + total) % total;
    slider.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

  // Auto-advance every 5 s
  let autoPlay = setInterval(() => goTo(current + 1), 5000);

  slider.parentElement.addEventListener('mouseenter', () => clearInterval(autoPlay));
  slider.parentElement.addEventListener('mouseleave', () => {
    autoPlay = setInterval(() => goTo(current + 1), 5000);
  });

  goTo(0);
}

/* ── Mobile Menu Toggle ─────────────────────────────────────── */
function initMobileMenu() {
  const hamburger = $('.hamburger');
  const mobileMenu = $('.mobile-menu');
  const closeBtn = $('.mobile-menu-close');

  if (!hamburger || !mobileMenu) return;

  function openMenu() {
    hamburger.classList.add('open');
    mobileMenu.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    hamburger.classList.remove('open');
    mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', () =>
    mobileMenu.classList.contains('open') ? closeMenu() : openMenu()
  );

  if (closeBtn) closeBtn.addEventListener('click', closeMenu);

  $$('.mobile-menu a').forEach(a => a.addEventListener('click', closeMenu));
}

/* ── Sticky Nav Shadow ──────────────────────────────────────── */
function initNavScroll() {
  const navbar = $('.navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.style.boxShadow = window.scrollY > 20
      ? '0 4px 20px rgba(74,0,130,.12)'
      : '0 2px 8px rgba(74,0,130,.06)';
  }, { passive: true });
}

/* ── Active Nav Link ────────────────────────────────────────── */
function setActiveNavLink() {
  const path = window.location.pathname.split('/').pop() || 'index.html';
  $$('.nav-menu a, .mobile-menu a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href === path || (path === 'index.html' && href === '#') || href === path.replace('.html', '')) {
      a.classList.add('active');
    }
  });
}

/* ── Newsletter Dummy Submit ────────────────────────────────── */
function initNewsletter() {
  const form = $('.newsletter-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const inp = form.querySelector('input[type="email"]');
    if (!inp || !inp.value) return;
    showToast('Thank you for subscribing! ✨');
    inp.value = '';
  });
}

/* ── Contact Form ───────────────────────────────────────────── */
function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    showToast('Message sent! We\'ll respond soon. 💜');
    form.reset();
  });
}

/* ── Init ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  bindAddToCartButtons();
  initTestimonialSlider();
  initMobileMenu();
  initNavScroll();
  setActiveNavLink();
  initNewsletter();
  initContactForm();
  renderCart();          // only does work on cart.html
  ShopFilter.init();     // only does work on shop.html
});

/* ═══════════════════════════════════════════════════════════
   SHOP FILTER & SORT MODULE
   ─────────────────────────────────────────────────────────
   Structured for easy REST API integration:
   - updateState()   → builds a clean filter payload
   - filterAndSort() → applies filters locally (swap for API call)
   - matchesFilters() → pure predicate, easy to unit-test
═══════════════════════════════════════════════════════════ */
const ShopFilter = (() => {
  'use strict';

  /* ── Internal state (mirrors future API request payload) ── */
  let state = {
    categories: [],   // [] = show all
    maxPrice: 6000,
    sizes: [],   // [] = show all
    color: null,
    inStock: true,
    preOrder: false,
    sort: 'featured',
  };

  /* ── Cached DOM references ──────────────────────────────── */
  let grid, allCards, resultsCount, noMsg, priceRange, priceLabel, sortSel;

  /* ── Public init ────────────────────────────────────────── */
  function init() {
    grid = document.getElementById('products-container');
    if (!grid) return;   // not on shop page

    // Cache cards and stamp original order index
    allCards = [...grid.querySelectorAll('.product-card')].map((card, i) => {
      card.dataset.index = i;
      return card;
    });

    resultsCount = document.getElementById('results-count');
    noMsg = document.getElementById('no-products-msg');
    priceRange = document.getElementById('price-range');
    priceLabel = document.getElementById('price-max-lbl');
    sortSel = document.getElementById('sort-select');

    _bindEvents();
    _filterAndSort();  // run once on load to apply defaults
  }

  /* ── Event binding ──────────────────────────────────────── */
  function _bindEvents() {
    const allCatCb = document.getElementById('filter-cat-all');

    // Category checkboxes
    document.querySelectorAll('.filter-cat').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.value === 'all' && cb.checked) {
          // "All" selected → uncheck specific categories
          document.querySelectorAll('.filter-cat:not([value="all"])').forEach(c => c.checked = false);
        } else {
          // Specific category selected → uncheck "All"
          if (allCatCb) allCatCb.checked = false;
          // If nothing remains checked, re-check "All"
          const anyOn = [...document.querySelectorAll('.filter-cat:not([value="all"])')].some(c => c.checked);
          if (!anyOn && allCatCb) allCatCb.checked = true;
        }
        _updateState();
      });
    });

    // Price range
    if (priceRange) {
      priceRange.addEventListener('input', () => {
        if (priceLabel) priceLabel.textContent = '₹' + Number(priceRange.value).toLocaleString('en-IN');
        _updateState();
      });
    }

    // Size checkboxes
    document.querySelectorAll('.filter-size').forEach(cb => cb.addEventListener('change', _updateState));

    // Colour swatches (toggle active state)
    document.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        const wasActive = swatch.classList.contains('active');
        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        if (!wasActive) swatch.classList.add('active');
        _updateState();
      });
    });

    // Availability
    document.querySelectorAll('.filter-avail').forEach(cb => cb.addEventListener('change', _updateState));

    // Sort
    if (sortSel) sortSel.addEventListener('change', _updateState);

    // Clear All button (sidebar)
    const clearBtn = document.getElementById('btn-clear-filters');
    if (clearBtn) clearBtn.addEventListener('click', _clearAll);

    // Clear All link inside "no products" message
    const noMsgClear = document.getElementById('no-products-clear');
    if (noMsgClear) noMsgClear.addEventListener('click', _clearAll);
  }

  /* ── Read DOM → update state object ────────────────────── */
  function _updateState() {
    state.categories = [...document.querySelectorAll('.filter-cat:not([value="all"]):checked')]
      .map(cb => cb.value);

    state.maxPrice = parseInt(priceRange?.value || 6000, 10);

    state.sizes = [...document.querySelectorAll('.filter-size:checked')].map(cb => cb.value);

    state.color = document.querySelector('.color-swatch.active')?.dataset.color || null;

    state.inStock = document.getElementById('filter-avail-instock')?.checked ?? true;
    state.preOrder = document.getElementById('filter-avail-preorder')?.checked ?? false;

    state.sort = sortSel?.value || 'featured';

    _filterAndSort();
  }

  /* ── Sort + filter the grid ─────────────────────────────── */
  function _filterAndSort() {
    // 1. Sort — work on a shallow copy so allCards order is preserved
    const sorted = [...allCards].sort((a, b) => {
      const pa = parseInt(a.dataset.price, 10);
      const pb = parseInt(b.dataset.price, 10);
      const ia = parseInt(a.dataset.index, 10);
      const ib = parseInt(b.dataset.index, 10);
      switch (state.sort) {
        case 'price-asc': return pa - pb;
        case 'price-desc': return pb - pa;
        default: return ia - ib;  // featured & newest = original order
      }
    });

    // 2. Re-order DOM nodes
    sorted.forEach(card => grid.appendChild(card));

    // 3. Show / hide
    let visible = 0;
    sorted.forEach(card => {
      const show = _matchesFilters(card);
      if (show) {
        card.classList.remove('product-hidden');
        visible++;
      } else {
        card.classList.add('product-hidden');
      }
    });

    // 4. Update results count
    if (resultsCount) {
      resultsCount.textContent = `${visible} Product${visible !== 1 ? 's' : ''} Found`;
    }

    // 5. "No products" message
    if (noMsg) noMsg.style.display = visible === 0 ? 'flex' : 'none';

    // 6. Re-bind cart buttons for newly ordered cards
    bindAddToCartButtons();
  }

  /* ── Pure filter predicate (AND logic across all filters) ── */
  function _matchesFilters(card) {
    const cardCat = card.dataset.category || '';
    const cardPrice = parseInt(card.dataset.price || 0, 10);
    const cardSizes = (card.dataset.sizes || '').split(',').map(s => s.trim());
    const cardColor = card.dataset.color || '';
    const cardStock = card.dataset.stock === 'true';

    // ✔ Category — OR logic across selected categories
    if (state.categories.length && !state.categories.includes(cardCat)) return false;

    // ✔ Price — must be ≤ slider max
    if (cardPrice > state.maxPrice) return false;

    // ✔ Size — item must have at least one of the selected sizes
    if (state.sizes.length && !state.sizes.some(s => cardSizes.includes(s))) return false;

    // ✔ Colour — exact match when a swatch is active
    if (state.color && cardColor !== state.color) return false;

    // ✔ Availability
    const inStockWanted = state.inStock;
    const preOrderWanted = state.preOrder;
    if (inStockWanted && !preOrderWanted && !cardStock) return false;
    if (preOrderWanted && !inStockWanted && cardStock) return false;

    return true;
  }

  /* ── Reset all filters to defaults ─────────────────────── */
  function _clearAll() {
    // Categories
    document.querySelectorAll('.filter-cat').forEach(cb => {
      cb.checked = cb.value === 'all';
    });

    // Price range
    if (priceRange) {
      priceRange.value = priceRange.max;
      if (priceLabel) priceLabel.textContent = '₹' + Number(priceRange.max).toLocaleString('en-IN');
    }

    // Sizes
    document.querySelectorAll('.filter-size').forEach(cb => cb.checked = false);

    // Colour swatches
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));

    // Availability — reset to "In Stock" default
    const inStockCb = document.getElementById('filter-avail-instock');
    const preOrderCb = document.getElementById('filter-avail-preorder');
    if (inStockCb) inStockCb.checked = true;
    if (preOrderCb) preOrderCb.checked = false;

    // Sort
    if (sortSel) sortSel.value = 'featured';

    _updateState();
    showToast('Filters cleared');
  }

  /* ── Public API ─────────────────────────────────────────── */
  return { init };
})();

