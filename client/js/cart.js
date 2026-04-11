import { updateBadges } from "./app.js";
import { clientImageUrl } from "./data.js";
import { showToast } from "./toast.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readCart() {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
}

function writeCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateBadges();
  renderCartUI();
}

function removeItem(index) {
  const cart = readCart();
  const removed = cart[index];
  cart.splice(index, 1);
  writeCart(cart);
  if (removed?.name) showToast(`Removed “${removed.name}” from your bag.`, "info");
}

function changeQty(index, delta) {
  const cart = readCart();
  const item = cart[index];
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  writeCart(cart);
}

function renderCartUI() {
  const itemsEl = document.getElementById("cartItems");
  const summaryEl = document.getElementById("cartSummary");
  if (!itemsEl || !summaryEl) return;

  const cart = readCart();

  if (!cart.length) {
    itemsEl.innerHTML = `
      <div class="empty-cart">
        <p>Your bag is empty.</p>
        <a href="shop.html" class="btn-primary">Continue shopping</a>
      </div>`;
    summaryEl.innerHTML = "";
    return;
  }

  itemsEl.innerHTML = cart
    .map(
      (item, idx) => {
        const eng = String(item.engraving || "").trim();
        const engRow = eng
          ? `<p class="cart-item__engraving">Engraving: <span class="cart-item__engraving-text">“${escapeHtml(eng)}”</span></p>`
          : "";
        return `
    <div class="cart-item" data-idx="${idx}">
      <img class="cart-item__img" src="${clientImageUrl(item.image || "")}" alt="">
      <div class="cart-item__info">
        <h3>${escapeHtml(item.name || "Item")}</h3>
        ${engRow}
        <div class="cart-item__meta">₹${item.price} each</div>
        <div class="cart-item__price">₹${item.price * item.quantity}</div>
        <span class="cart-item__remove" data-idx="${idx}" role="button" tabindex="0">Remove</span>
      </div>
      <div class="cart-item__qty">
        <button type="button" class="qty-btn" data-act="minus" data-idx="${idx}">−</button>
        <span>${item.quantity}</span>
        <button type="button" class="qty-btn" data-act="plus" data-idx="${idx}">+</button>
      </div>
    </div>`;
      }
    )
    .join("");

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  summaryEl.innerHTML = `
    <h2>Order summary</h2>
    <div class="summary-row"><span>Subtotal</span><span>₹${subtotal}</span></div>
    <div class="summary-row"><span>Shipping</span><span>At checkout</span></div>
    <div class="summary-row summary-row--total"><span>Est. total</span><span>₹${subtotal}</span></div>
    <p class="cart-checkout-hint" style="font-size:var(--t-xs);color:var(--text-mid);margin:var(--s4) 0;">Shipping &amp; tax calculated at checkout. Free delivery over ₹5,000.</p>
    <a class="btn-primary checkout-btn" id="checkoutBtn" href="checkout.html">PROCEED TO CHECKOUT</a>
  `;

  itemsEl.querySelectorAll(".cart-item__remove").forEach((el) => {
    const idx = Number(el.dataset.idx);
    const go = () => removeItem(idx);
    el.addEventListener("click", go);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    });
  });

  itemsEl.querySelectorAll(".cart-item__qty .qty-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.idx);
      const delta = btn.dataset.act === "plus" ? 1 : -1;
      changeQty(idx, delta);
    });
  });
}

document.addEventListener("DOMContentLoaded", renderCartUI);
