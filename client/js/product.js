import "./app.js";
import { getProduct, getProducts, clientImageUrl } from "./data.js";
import { renderProductCard, updateBadges } from "./app.js";
import { showToast } from "./toast.js";

let currentProduct = null;
let quantity = 1;

function productId(p) {
  if (!p) return "";
  const id = p.id ?? p._id;
  return id != null ? String(id) : "";
}

function renderThumbs(images, mainImg) {
  const thumbs = document.getElementById("productThumbs");
  if (!thumbs || !images.length) {
    if (thumbs) thumbs.innerHTML = "";
    return;
  }

  thumbs.innerHTML = images
    .map(
      (src, i) =>
        `<img src="${clientImageUrl(src)}" alt="" class="${i === 0 ? "active" : ""}" data-full="${clientImageUrl(src)}" role="button" tabindex="0">`
    )
    .join("");

  thumbs.querySelectorAll("img").forEach((img) => {
    const activate = () => {
      if (mainImg) mainImg.src = img.dataset.full || img.src;
      thumbs.querySelectorAll("img").forEach((el) => el.classList.remove("active"));
      img.classList.add("active");
    };
    img.addEventListener("click", activate);
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });
}

async function loadCompleteLook(excludeId) {
  const carousel = document.getElementById("completeLookCarousel");
  if (!carousel) return;

  const all = await getProducts();
  const others = all
    .filter((p) => productId(p) !== excludeId)
    .slice(0, 12);
  carousel.innerHTML = others.map(renderProductCard).join("");
}

const DEFAULT_DESC_FALLBACK =
  "Hand-finished in small batches, this piece is designed for both everyday wear and special occasions. Subtle variations in texture are a hallmark of artisanal silverwork and make each item unique.";

const CARE_COPY =
  "Most TAAVINI jewellery is crafted in 92.5 sterling silver unless the product page states otherwise. Store in the soft pouch provided, away from humidity. Clean gently with a lint-free cloth; for deeper cleaning, use a silver-care solution as directed. Remove pieces before swimming, workouts, or applying perfume and lotion to preserve polish and any delicate details.";

const DELIVERY_COPY =
  "Standard delivery typically reaches metro cities within 4–6 business days; other pin codes may take a little longer. Express options (1–2 days) are available in select locations at checkout. Enjoy free shipping on orders over ₹5,000. If you change your mind, unused items in original packaging may be returned within 30 days—see our returns portal for a prepaid label and refund timeline.";

function wirePdpAccordions() {
  const root = document.getElementById("pdpAccordions");
  if (!root) return;

  root.querySelectorAll(".accordion").forEach((acc) => {
    const btn = acc.querySelector(".accordion__trigger");
    const body = acc.querySelector(".accordion__body");
    const icon = acc.querySelector(".accordion__icon");
    if (!btn || !body) return;

    btn.addEventListener("click", () => {
      const willOpen = body.hidden;
      body.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
      if (icon) icon.textContent = willOpen ? "−" : "+";
    });
  });
}

function wireQuantityControls() {
  quantity = 1;
  const qtyVal = document.getElementById("qtyVal");
  if (qtyVal) qtyVal.textContent = String(quantity);

  document.getElementById("qtyMinus")?.addEventListener("click", () => {
    quantity = Math.max(1, quantity - 1);
    if (qtyVal) qtyVal.textContent = String(quantity);
  });
  document.getElementById("qtyPlus")?.addEventListener("click", () => {
    quantity += 1;
    if (qtyVal) qtyVal.textContent = String(quantity);
  });
}

function wireEngravingControls() {
  const toggle = document.getElementById("engravingToggle");
  const wrap = document.getElementById("engravingInput");
  const input = document.getElementById("engravingText");
  const countEl = document.getElementById("engravingCharCount");
  if (!toggle || !wrap || !input) return;

  const syncCount = () => {
    if (countEl) countEl.textContent = `${input.value.length}/20`;
  };

  const applyVisibility = () => {
    const on = toggle.checked;
    wrap.classList.toggle("active", on);
    if (!on) {
      input.value = "";
      syncCount();
    } else {
      queueMicrotask(() => input.focus());
    }
  };

  toggle.addEventListener("change", applyVisibility);
  input.addEventListener("input", syncCount);
  applyVisibility();
  syncCount();
}

function cartLineKey(id, engraving) {
  const e = String(engraving || "").trim();
  return `${String(id)}|${e}`;
}

function addCurrentToCart() {
  if (!currentProduct) return;
  const id = productId(currentProduct);
  const images = currentProduct.images || [];
  const toggle = document.getElementById("engravingToggle");
  const input = document.getElementById("engravingText");
  const wantEngraving = Boolean(toggle?.checked);
  const engraving = wantEngraving
    ? String(input?.value || "")
        .trim()
        .slice(0, 20)
    : "";

  if (wantEngraving && !engraving) {
    showToast("Please type your engraving (up to 20 characters), or turn off engraving.", "info");
    input?.focus();
    return;
  }

  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const key = cartLineKey(id, engraving);
  const existing = cart.find(
    (i) => cartLineKey(i.id, i.engraving) === key
  );

  if (existing) existing.quantity += quantity;
  else {
    const line = {
      id,
      name: currentProduct.name,
      price: currentProduct.price,
      quantity,
      image: clientImageUrl(images[0] || ""),
    };
    if (engraving) line.engraving = engraving;
    cart.push(line);
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  updateBadges();
  const n = existing ? existing.quantity : quantity;
  showToast(
    n > 1
      ? `Updated bag — ${n} × ${currentProduct.name} in your bag.`
      : `Added to bag — ${currentProduct.name}.`,
    "success"
  );
}

function showNotFound() {
  const info = document.getElementById("pdpInfo");
  if (info) {
    info.innerHTML =
      '<p class="pdp__description">Product not found.</p><p><a href="shop.html">Back to shop</a></p>';
  }
}

function fillPdp(product) {
  currentProduct = product;
  const images = (product.images && product.images.length
    ? product.images
    : []
  ).map(clientImageUrl);

  const mainImg = document.getElementById("mainProductImg");
  if (mainImg) {
    mainImg.src = images[0] || "";
    mainImg.alt = product.name || "";
  }
  renderThumbs(images, mainImg);

  const pdpName = document.getElementById("pdpName");
  const pdpTitle = document.getElementById("pdpTitle");
  if (pdpName) pdpName.textContent = product.name || "";
  if (pdpTitle) pdpTitle.textContent = product.name || "";

  const saleEl = document.getElementById("pdpSalePrice");
  const origEl = document.getElementById("pdpOrigPrice");
  if (saleEl) saleEl.textContent = `₹${product.price}`;
  if (origEl) {
    origEl.textContent =
      product.badge === "SALE"
        ? `₹${Math.round(Number(product.price) * 1.15)}`
        : "";
  }

  const mat = document.getElementById("pdpMaterial");
  const wt = document.getElementById("pdpWeight");
  const accDesc = document.getElementById("accDescText");
  const accCare = document.getElementById("accCareText");
  const accShip = document.getElementById("accShipText");
  if (mat) mat.textContent = product.material || "—";
  if (wt) wt.textContent = product.weight || "—";
  if (accDesc) {
    accDesc.textContent =
      (product.description && String(product.description).trim()) ||
      DEFAULT_DESC_FALLBACK;
  }
  if (accCare) accCare.textContent = CARE_COPY;
  if (accShip) accShip.textContent = DELIVERY_COPY;

  document.getElementById("addToCartBtn")?.addEventListener("click", addCurrentToCart);
  document.getElementById("addToWishlistBtn")?.addEventListener("click", () => {
    if (!currentProduct) return;
    window.toggleWishlist(productId(currentProduct));
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    showNotFound();
    return;
  }

  const product = await getProduct(id);
  if (!product) {
    showNotFound();
    return;
  }

  wireQuantityControls();
  wireEngravingControls();
  wirePdpAccordions();
  fillPdp(product);
  await loadCompleteLook(productId(product));
});
