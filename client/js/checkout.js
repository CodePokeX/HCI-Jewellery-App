import { API, clientImageUrl } from "./data.js";
import { showToast } from "./toast.js";
import "./app.js";

const ADDR_KEY = "taaviniCheckoutAddress";

function readCart() {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
}

function cartSubtotal(cart) {
  return cart.reduce((s, i) => s + i.price * i.quantity, 0);
}

function shippingForSubtotal(subtotal) {
  return subtotal >= 5000 ? 0 : 99;
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function requireAuth() {
  const user = getUser();
  if (!user?.token) {
    const page = window.location.pathname.split("/").pop() || "checkout.html";
    const next = encodeURIComponent(page + window.location.search);
    showToast("Please sign in to continue checkout.", "info");
    window.location.href = `login.html?next=${next}`;
    return null;
  }
  return user;
}

function getStep() {
  const s = new URLSearchParams(window.location.search).get("step");
  const n = s ? parseInt(s, 10) : 1;
  if (n < 1 || n > 4 || Number.isNaN(n)) return 1;
  return n;
}

function setStep(n) {
  const url = new URL(window.location.href);
  url.searchParams.set("step", String(n));
  window.history.replaceState({}, "", url.toString());
  updateStepIndicators(n);
}

function updateStepIndicators(current) {
  document.querySelectorAll("[data-step-li]").forEach((li) => {
    const sn = parseInt(li.getAttribute("data-step-li"), 10);
    li.classList.remove("checkout-step--active", "checkout-step--done");
    if (sn < current) li.classList.add("checkout-step--done");
    if (sn === current) li.classList.add("checkout-step--active");
  });
}

function readAddress() {
  try {
    return JSON.parse(sessionStorage.getItem(ADDR_KEY) || "null");
  } catch {
    return null;
  }
}

function saveAddress(data) {
  sessionStorage.setItem(ADDR_KEY, JSON.stringify(data));
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function engravingLineHtml(item) {
  const t = String(item.engraving || "").trim();
  if (!t) return "";
  return `<div class="checkout-engraving">Engraving: <em>${escapeHtml(t)}</em></div>`;
}

function renderOrderAside(cart, step) {
  const aside = document.getElementById("checkoutAside");
  if (!aside) return;

  const subtotal = cartSubtotal(cart);
  const ship = shippingForSubtotal(subtotal);
  const total = subtotal + ship;

  const lines = cart
    .map(
      (i) => `
    <div class="checkout-mini-item">
      <img src="${clientImageUrl(i.image || "")}" alt="">
      <div>
        <div style="font-weight:600;color:var(--navy);">${escapeHtml(i.name)}</div>
        ${engravingLineHtml(i)}
        <div style="color:var(--text-mid);">Qty ${i.quantity}</div>
      </div>
      <div style="font-family:var(--serif);">₹${i.price * i.quantity}</div>
    </div>`
    )
    .join("");

  aside.innerHTML = `
    <h2>Order summary</h2>
    ${lines || "<p class=\"checkout-note\">No items</p>"}
    <div class="checkout-line"><span>Subtotal</span><span>₹${subtotal}</span></div>
    <div class="checkout-line"><span>Shipping</span><span>${ship === 0 ? "FREE" : `₹${ship}`}</span></div>
    <div class="checkout-line checkout-line--strong"><span>Total</span><span>₹${total}</span></div>
    ${step < 4 ? `<p class="checkout-note" style="margin-top:var(--s6);">Free delivery on orders over ₹5,000.</p>` : ""}
  `;
}

function renderStep1(cart) {
  const main = document.getElementById("checkoutMain");
  if (!main) return;

  if (!cart.length) {
    main.innerHTML = `
      <h1 class="checkout-title">Your bag is empty</h1>
      <p class="checkout-sub">Add something beautiful before checkout.</p>
      <a class="btn-primary" href="shop.html">Continue shopping</a>`;
    document.getElementById("checkoutAside").innerHTML = "";
    return;
  }

  const items = cart
    .map(
      (i, idx) => `
    <div class="checkout-review-item">
      <img src="${clientImageUrl(i.image || "")}" alt="">
      <div>
        <h3>${escapeHtml(i.name)}</h3>
        ${engravingLineHtml(i)}
        <div style="font-size:var(--t-xs);color:var(--text-mid);">₹${i.price} each</div>
      </div>
      <div style="font-family:var(--serif);font-size:var(--t-md);">× ${i.quantity}</div>
    </div>`
    )
    .join("");

  main.innerHTML = `
    <h1 class="checkout-title">Review your bag</h1>
    <p class="checkout-sub">Check quantities. You can still edit items in your shopping bag.</p>
    <div>${items}</div>
    <div class="checkout-actions">
      <a class="btn-outline--ghost" href="cart.html">Edit bag</a>
      <button type="button" class="btn-primary" id="toStep2">Continue to delivery</button>
    </div>`;

  main.querySelector("#toStep2")?.addEventListener("click", () => {
    if (!requireAuth()) return;
    setStep(2);
    bootStep();
  });
}

function renderStep2(cart) {
  const main = document.getElementById("checkoutMain");
  const addr = readAddress() || {};

  main.innerHTML = `
    <h1 class="checkout-title">Delivery address</h1>
    <p class="checkout-sub">Where should we send your order?</p>
    <form id="addressForm">
      <div class="checkout-form-grid">
        <div class="checkout-field full-width">
          <label for="fullName">Full name</label>
          <input id="fullName" name="fullName" required value="${escapeHtml(addr.fullName || "")}">
        </div>
        <div class="checkout-field">
          <label for="phone">Phone</label>
          <input id="phone" name="phone" type="tel" required pattern="[0-9]{10}" placeholder="10-digit mobile" value="${escapeHtml(addr.phone || "")}">
        </div>
        <div class="checkout-field">
          <label for="pincode">PIN code</label>
          <input id="pincode" name="pincode" required pattern="[0-9]{6}" placeholder="6 digits" value="${escapeHtml(addr.pincode || "")}">
        </div>
        <div class="checkout-field full-width">
          <label for="line1">Address line 1</label>
          <input id="line1" name="line1" required value="${escapeHtml(addr.line1 || "")}">
        </div>
        <div class="checkout-field full-width">
          <label for="line2">Address line 2 (optional)</label>
          <input id="line2" name="line2" value="${escapeHtml(addr.line2 || "")}">
        </div>
        <div class="checkout-field">
          <label for="city">City</label>
          <input id="city" name="city" required value="${escapeHtml(addr.city || "")}">
        </div>
        <div class="checkout-field">
          <label for="state">State</label>
          <input id="state" name="state" required value="${escapeHtml(addr.state || "")}">
        </div>
        <div class="checkout-field full-width">
          <label for="country">Country</label>
          <input id="country" name="country" value="${escapeHtml(addr.country || "India")}">
        </div>
      </div>
      <div class="checkout-actions">
        <button type="button" class="btn-outline--ghost" id="backTo1">Back</button>
        <button type="submit" class="btn-primary">Continue to payment</button>
      </div>
    </form>`;

  main.querySelector("#backTo1")?.addEventListener("click", () => {
    setStep(1);
    bootStep();
  });

  main.querySelector("#addressForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    saveAddress(data);
    showToast("Delivery details saved.", "success");
    setStep(3);
    bootStep();
  });
}

function renderStep3(cart) {
  const main = document.getElementById("checkoutMain");
  const addr = readAddress();
  if (!addr?.line1) {
    showToast("Please add a delivery address first.", "info");
    setStep(2);
    bootStep();
    return;
  }

  const subtotal = cartSubtotal(cart);
  const ship = shippingForSubtotal(subtotal);
  const total = subtotal + ship;

  const paymentRecap = cart
    .map(
      (i) => `
    <div class="checkout-payment-recap__row">
      <div class="checkout-payment-recap__main">
        <span class="checkout-payment-recap__name">${escapeHtml(i.name)}</span>
        <span class="checkout-payment-recap__qty"> × ${i.quantity}</span>
        ${engravingLineHtml(i)}
      </div>
      <span class="checkout-payment-recap__price">₹${i.price * i.quantity}</span>
    </div>`
    )
    .join("");

  main.innerHTML = `
    <h1 class="checkout-title">Payment</h1>
    <p class="checkout-sub">Pay securely with Razorpay (cards, UPI, netbanking, wallets).</p>
    <div class="checkout-alert">
      You will complete payment in a secure Razorpay window. Your card details are never stored on our servers.
    </div>
    <div class="checkout-payment-recap">
      <h2 class="checkout-payment-recap__title">Order items</h2>
      ${paymentRecap}
    </div>
    <div style="font-size:var(--t-sm);line-height:1.7;color:var(--text-mid);margin-bottom:var(--s6);">
      <strong style="color:var(--navy);">Deliver to:</strong><br>
      ${escapeHtml(addr.fullName)}<br>
      ${escapeHtml(addr.line1)}${addr.line2 ? `, ${escapeHtml(addr.line2)}` : ""}<br>
      ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} ${escapeHtml(addr.pincode)}<br>
      ${escapeHtml(addr.country || "India")}<br>
      Phone: ${escapeHtml(addr.phone)}
    </div>
    <div class="checkout-actions">
      <button type="button" class="btn-outline--ghost" id="backTo2">Back</button>
      <button type="button" class="btn-primary" id="payBtn">Pay ₹${total} with Razorpay</button>
    </div>`;

  main.querySelector("#backTo2")?.addEventListener("click", () => {
    setStep(2);
    bootStep();
  });

  main.querySelector("#payBtn")?.addEventListener("click", () => startRazorpay(cart, addr));
}

async function startRazorpay(cart, shippingAddress) {
  const user = requireAuth();
  if (!user) return;

  const items = cart.map((i) => ({ product: i.id, quantity: i.quantity }));
  const payBtn = document.getElementById("payBtn");
  if (payBtn) {
    payBtn.disabled = true;
    payBtn.textContent = "Preparing payment…";
  }

  try {
    const res = await fetch(`${API}/checkout/create-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({ items, shippingAddress }),
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.message || "Could not start payment.", "error");
      if (payBtn) {
        payBtn.disabled = false;
        payBtn.textContent = `Pay with Razorpay`;
      }
      return;
    }

    if (typeof Razorpay === "undefined") {
      showToast("Payment script failed to load. Refresh and try again.", "error");
      if (payBtn) payBtn.disabled = false;
      return;
    }

    const options = {
      key: data.keyId,
      amount: data.amount,
      currency: data.currency || "INR",
      order_id: data.razorpayOrderId,
      name: "TAAVINI",
      description: `Order ${data.orderNumber}`,
      handler: async function (response) {
        await verifyPayment(response, data.dbOrderId, user.token);
      },
      prefill: data.prefill || {},
      theme: { color: "#0F1F3D" },
      modal: {
        ondismiss: () => {
          showToast("Payment window closed.", "info");
          if (payBtn) {
            payBtn.disabled = false;
            payBtn.textContent = `Pay ₹${cartSubtotal(cart) + shippingForSubtotal(cartSubtotal(cart))} with Razorpay`;
          }
        },
      },
    };

    const rzp = new Razorpay(options);
    rzp.on("payment.failed", function (resp) {
      showToast(
        resp?.error?.description || "Payment failed. Try another method.",
        "error"
      );
      if (payBtn) {
        payBtn.disabled = false;
        payBtn.textContent = `Pay ₹${cartSubtotal(cart) + shippingForSubtotal(cartSubtotal(cart))} with Razorpay`;
      }
    });
    rzp.open();
  } catch (err) {
    console.error(err);
    showToast("Network error. Check your connection.", "error");
    if (payBtn) payBtn.disabled = false;
  }
}

async function verifyPayment(rzpResponse, dbOrderId, token) {
  showToast("Verifying payment…", "info", 2500);
  try {
    const res = await fetch(`${API}/checkout/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        dbOrderId,
        razorpay_order_id: rzpResponse.razorpay_order_id,
        razorpay_payment_id: rzpResponse.razorpay_payment_id,
        razorpay_signature: rzpResponse.razorpay_signature,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.message || "Verification failed.", "error");
      return;
    }

    localStorage.removeItem("cart");
    sessionStorage.removeItem(ADDR_KEY);
    showToast("Thank you! Your order is confirmed.", "success", 5000);

    const url = new URL(window.location.href);
    url.searchParams.set("step", "4");
    url.searchParams.set("id", dbOrderId);
    window.location.href = url.toString();
  } catch (e) {
    console.error(e);
    showToast("Could not verify payment. Contact support with your receipt.", "error");
  }
}

async function renderStep4() {
  const main = document.getElementById("checkoutMain");
  const aside = document.getElementById("checkoutAside");
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const user = getUser();

  if (!id || !user?.token) {
    main.innerHTML = `
      <div class="checkout-success">
        <p class="checkout-sub">We could not load order details.</p>
        <a class="btn-primary" href="shop.html">Continue shopping</a>
      </div>`;
    if (aside) aside.innerHTML = "";
    return;
  }

  main.innerHTML = `<p class="checkout-sub">Loading confirmation…</p>`;

  try {
    const res = await fetch(`${API}/checkout/order/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    const order = await res.json();
    if (!res.ok) throw new Error(order.message);

    const items =
      order.items
        ?.map((line) => {
          const p = line.product;
          const name = p?.name || "Item";
          return `<li style="margin-bottom:var(--s2);">${escapeHtml(name)} × ${line.quantity}</li>`;
        })
        .join("") || "";

    main.innerHTML = `
      <div class="checkout-success">
        <div class="checkout-success__icon" aria-hidden="true">✓</div>
        <h1 class="checkout-title">Order confirmed</h1>
        <p class="checkout-sub">Thank you for shopping with TAAVINI.</p>
        <p style="font-size:var(--t-md);color:var(--navy);font-weight:600;">
          Order number: ${escapeHtml(order.orderNumber || "")}
        </p>
        <p class="checkout-note">A confirmation has been saved to your account. We will email you when your order ships.</p>
        <ul style="text-align:left;max-width:420px;margin:var(--s8) auto;font-size:var(--t-sm);color:var(--text-mid);list-style:disc;padding-left:var(--s6);">
          ${items}
        </ul>
        <div style="margin-top:var(--s10);display:flex;gap:var(--s4);justify-content:center;flex-wrap:wrap;">
          <a class="btn-primary" href="orders.html">View your orders</a>
          <a class="btn-outline--ghost" href="shop.html">Continue shopping</a>
          <a class="btn-outline--ghost" href="index.html">Home</a>
        </div>
      </div>`;

    if (aside) {
      aside.innerHTML = `
        <h2>Payment received</h2>
        <div class="checkout-line"><span>Total paid</span><span>₹${order.total}</span></div>
        <div class="checkout-line"><span>Status</span><span style="color:var(--gold);font-weight:600;">${order.paymentStatus === "paid" ? "Paid" : order.paymentStatus}</span></div>
      `;
    }
  } catch {
    main.innerHTML = `
      <div class="checkout-success">
        <h1 class="checkout-title">Order placed</h1>
        <p class="checkout-sub">Your payment was processed. If you do not see details here, check your email.</p>
        <a class="btn-primary" href="shop.html">Continue shopping</a>
      </div>`;
  }
}

function bootStep() {
  const step = getStep();
  const cart = readCart();
  updateStepIndicators(step);

  if (step === 4) {
    if (!getUser()?.token) {
      requireAuth();
      return;
    }
  } else if (step >= 2 && !requireAuth()) {
    return;
  }

  if (step === 4) {
    renderStep4();
    return;
  }

  if (!cart.length && step > 1) {
    showToast("Your bag is empty.", "info");
    window.location.href = "shop.html";
    return;
  }

  renderOrderAside(cart, step);

  if (step === 1) renderStep1(cart);
  else if (step === 2) renderStep2(cart);
  else if (step === 3) renderStep3(cart);
}

document.addEventListener("DOMContentLoaded", () => {
  bootStep();
});
