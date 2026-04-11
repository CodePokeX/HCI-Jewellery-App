import "./app.js";
import { getProducts, clientImageUrl } from "./data.js";
import { updateBadges } from "./app.js";
import { showToast } from "./toast.js";

function readWishlistIds() {
  try {
    const raw = JSON.parse(localStorage.getItem("wishlist") || "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

function readCart() {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function addProductToBag(product) {
  const id = String(product.id ?? product._id ?? "");
  if (!id) return;
  const cart = readCart();
  const existing = cart.find(
    (i) => String(i.id) === id && !String(i.engraving || "").trim()
  );
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id,
      name: product.name,
      price: product.price,
      quantity: 1,
      image: clientImageUrl(product.images?.[0] || ""),
    });
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  updateBadges();
  showToast(`Added “${product.name}” to your bag.`, "success");
}

function renderWishlist(productsById, ids) {
  const root = document.getElementById("wishlistRoot");
  if (!root) return;

  if (!ids.length) {
    root.innerHTML = `
      <div class="wishlist-empty">
        <p>Your wishlist is empty. Save pieces you love from the shop or product pages.</p>
        <a class="btn-primary" href="shop.html">Browse jewellery</a>
      </div>`;
    return;
  }

  const rows = ids
    .map((wid) => productsById.get(wid))
    .filter(Boolean)
    .map((p) => {
      const id = String(p.id ?? p._id ?? "");
      const name = escapeHtml(p.name || "Item");
      const href = `product.html?id=${encodeURIComponent(id)}`;
      return `
      <article class="wishlist-item" data-id="${escapeHtml(id)}">
        <a href="${href}"><img class="wishlist-item__img" src="${escapeHtml(clientImageUrl(p.images?.[0] || ""))}" alt=""></a>
        <div class="wishlist-item__info">
          <h2><a href="${href}">${name}</a></h2>
          <div class="wishlist-item__price">₹${Number(p.price)}</div>
        </div>
        <div class="wishlist-item__actions">
          <button type="button" class="btn-primary wishlist-add-bag" data-id="${escapeHtml(id)}">Add to bag</button>
          <button type="button" class="btn-outline wishlist-remove" data-id="${escapeHtml(id)}">Remove</button>
        </div>
      </article>`;
    })
    .join("");

  root.innerHTML = `<div class="wishlist-items">${rows}</div>`;

  root.querySelectorAll(".wishlist-add-bag").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const p = productsById.get(id);
      if (p) addProductToBag(p);
    });
  });

  root.querySelectorAll(".wishlist-remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      if (id) window.toggleWishlist(id);
      renderWishlist(productsById, readWishlistIds());
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  let ids = readWishlistIds();
  const all = await getProducts();
  const productsById = new Map();
  for (const p of all) {
    const id = String(p.id ?? p._id ?? "");
    if (id) productsById.set(id, p);
  }
  const validIds = ids.filter((id) => productsById.has(id));
  if (validIds.length !== ids.length) {
    localStorage.setItem("wishlist", JSON.stringify(validIds));
    updateBadges();
    ids = validIds;
  }
  renderWishlist(productsById, validIds);
});
