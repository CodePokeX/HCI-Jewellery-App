import { getProducts, clientImageUrl } from './data.js';
import { showToast } from './toast.js';

let ALL_PRODUCTS = [];

document.addEventListener('DOMContentLoaded', async () => {
  initTicker();
  initHeaderScroll();
  initNavToggle();
  await initSearch();
  updateBadges();
  initNewsletter();
  initUserUI();
  initTopbarOrdersLink();

  await loadBestsellers();
});

// ======================
// USER UI (NEW)
// ======================
function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function initUserUI() {
  const user = readStoredUser();
  const section = document.getElementById("userSection");

  if (!section) return;

  if (user) {
    section.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-size:12px;">${user.email}</span>
        <button onclick="logout()" style="font-size:12px;">Logout</button>
      </div>
    `;
  }
}

/** Top utility nav: show Orders only when logged in (JWT in localStorage). */
function initTopbarOrdersLink() {
  const nav = document.querySelector(".topbar__right");
  if (!nav) return;

  let link = document.getElementById("topbarOrdersLink");
  if (!link) {
    link = document.createElement("a");
    link.id = "topbarOrdersLink";
    link.href = "orders.html";
    link.textContent = "ORDERS";
    link.className = "topbar__orders";
    nav.insertBefore(link, nav.firstChild);
  }

  const user = readStoredUser();
  link.hidden = !user?.token;
}

function logout() {
  localStorage.removeItem("user");
  location.reload();
}

window.logout = logout;

// ======================
// TICKER
// ======================
function initTicker() {
  const ticker = document.getElementById('ticker');
  if (!ticker) return;

  const messages = [
    "FREE DELIVERY OVER ₹5,000",
    "20% OFF ALL LOCKETS",
    "FREE GIFT WRAPPING ON EVERY ORDER"
  ];

  let index = 0;
  ticker.textContent = messages[index];

  setInterval(() => {
    ticker.style.opacity = 0;
    setTimeout(() => {
      index = (index + 1) % messages.length;
      ticker.textContent = messages[index];
      ticker.style.opacity = 1;
    }, 300);
  }, 4000);
}

// ======================
// HEADER SCROLL
// ======================
function initHeaderScroll() {
  const header = document.getElementById('siteHeader');
  if (!header) return;

  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 60);
  });
}

// ======================
// NAV TOGGLE
// ======================
function initNavToggle() {
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('megaMenu');
  const close = document.getElementById('menuClose');

  if (!toggle || !menu) return;

  const toggleMenu = () => {
    const isOpen = menu.classList.toggle('open');
    toggle.classList.toggle('open');
    menu.setAttribute('aria-hidden', !isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };

  toggle.addEventListener('click', toggleMenu);
  if (close) close.addEventListener('click', toggleMenu);
}

// ======================
// SEARCH
// ======================
async function initSearch() {
  const searchBtn = document.getElementById('searchBtn');
  const overlay = document.getElementById('searchOverlay');
  const close = document.getElementById('searchClose');
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');

  if (!searchBtn || !overlay) return;

  ALL_PRODUCTS = await getProducts();

  searchBtn.addEventListener('click', () => {
    overlay.classList.add('open');
    input.focus();
  });

  const closeSearch = () => overlay.classList.remove('open');

  if (close) close.addEventListener('click', closeSearch);

  input.addEventListener('keyup', () => {
    const query = input.value.toLowerCase().trim();

    if (query.length < 2) {
      results.innerHTML = '';
      return;
    }

    const matches = ALL_PRODUCTS
      .filter(p => p.name.toLowerCase().includes(query))
      .slice(0, 5);

    if (!matches.length) {
      results.innerHTML = '<p class="search-no-results" style="padding:var(--s4);color:rgba(255,255,255,0.7);font-size:var(--t-sm);">No matching products.</p>';
      return;
    }

    results.innerHTML = matches.map(p => `
      <a href="product.html?id=${p.id}" class="search-result-item">
        <img src="${clientImageUrl(p.images?.[0] || '')}">
        <span>${p.name}</span>
      </a>
    `).join('');
  });
}

// ======================
// BADGES
// ======================
export function updateBadges() {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');

  const cartBadge = document.getElementById('cartBadge');
  const wishlistBadge = document.getElementById('wishlistBadge');

  if (cartBadge) {
    cartBadge.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  if (wishlistBadge) {
    wishlistBadge.textContent = wishlist.length;
  }
}

// ======================
// NEWSLETTER
// ======================
function initNewsletter() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('Thanks — you are on the list.', 'success');
    form.innerHTML = '<p style="color: var(--gold); font-weight: 600;">✓ Thank you for subscribing!</p>';
  });
}

// ======================
// PRODUCT CARD
// ======================
function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderProductCard(p) {
  const name = escapeHtml(p.name);
  return `
    <div class="product-card">
      <a class="product-card__link" href="product.html?id=${p.id}">
        <div class="product-card__img-wrap">
          <img class="product-card__img" src="${clientImageUrl(p.images?.[0] || "")}" alt="${name}" loading="lazy">
        </div>
        <div class="product-card__info">
          <span class="product-card__name">${name}</span>
          <span class="product-card__price">₹${Number(p.price)}</span>
        </div>
      </a>
    </div>
  `;
}

// ======================
// WISHLIST
// ======================
function toggleWishlist(id) {
  let wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
  const sid = String(id);
  const index = wishlist.findIndex((x) => String(x) === sid);

  if (index === -1) {
    wishlist.push(sid);
    showToast('Saved to your wishlist.', 'success');
  } else {
    wishlist.splice(index, 1);
    showToast('Removed from wishlist.', 'info');
  }

  localStorage.setItem('wishlist', JSON.stringify(wishlist));
  updateBadges();
}

window.toggleWishlist = toggleWishlist;

let bestsellersCarouselControlsBound = false;

function initBestsellersCarouselControls(container) {
  if (bestsellersCarouselControlsBound) return;
  const wrap = container.closest(".carousel-wrap");
  if (!wrap) return;

  const progress = document.getElementById("bestsellersProgress");
  const prevBtn = wrap.querySelector(".carousel-btn--prev");
  const nextBtn = wrap.querySelector(".carousel-btn--next");

  const updateProgress = () => {
    const maxScroll = container.scrollWidth - container.clientWidth;
    const pct = maxScroll <= 0 ? 0 : (container.scrollLeft / maxScroll) * 100;
    if (progress) progress.style.width = `${pct}%`;
  };

  container.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  const scrollStep = () => Math.max(240, container.clientWidth * 0.45);

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      container.scrollBy({ left: -scrollStep(), behavior: "smooth" });
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      container.scrollBy({ left: scrollStep(), behavior: "smooth" });
    });
  }

  let isDown = false;
  let startX = 0;
  let startScrollLeft = 0;

  container.addEventListener("mousedown", (e) => {
    isDown = true;
    container.classList.add("active");
    startX = e.pageX - container.offsetLeft;
    startScrollLeft = container.scrollLeft;
  });

  container.addEventListener("mouseleave", () => {
    isDown = false;
    container.classList.remove("active");
  });

  container.addEventListener("mouseup", () => {
    isDown = false;
    container.classList.remove("active");
  });

  container.addEventListener("mousemove", (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - container.offsetLeft;
    container.scrollLeft = startScrollLeft - (x - startX) * 2;
  });

  updateProgress();
  bestsellersCarouselControlsBound = true;
}

async function loadBestsellers() {
  const container = document.getElementById("bestsellersCarousel");
  if (!container) return;

  try {
    const products = await getProducts();

    const bestsellers = products.filter(p => p.isBestseller);

    container.innerHTML = bestsellers.map(renderProductCard).join("");

    initBestsellersCarouselControls(container);
  } catch (err) {
    console.error("Failed to load bestsellers", err);
  }
}