import { API, clientImageUrl } from "./data.js";
import "./app.js";

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatOrderDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function trackSteps(order) {
  const labels = [
    "Ordered",
    "Processing",
    "Shipped",
    "Out for delivery",
    "Delivered",
  ];
  const pay = order.paymentStatus;
  if (pay === "failed") {
    return { steps: labels, doneIndex: 0, message: "Payment failed" };
  }
  if (pay === "pending") {
    return { steps: labels, doneIndex: 0, message: "Awaiting payment" };
  }
  const start = new Date(order.createdAt || order.paidAt || Date.now()).getTime();
  const days = (Date.now() - start) / 86400000;
  let doneIndex = 1;
  if (days >= 0.2) doneIndex = 2;
  if (days >= 1.5) doneIndex = 3;
  if (days >= 3.5) doneIndex = 4;
  if (days >= 6) doneIndex = 5;
  return { steps: labels, doneIndex, message: null };
}

function paymentBadgeClass(status) {
  if (status === "paid") return "badge-order--paid";
  if (status === "failed") return "badge-order--failed";
  return "badge-order--pending";
}

function renderOrder(order) {
  const num = escapeHtml(order.orderNumber || "—");
  const placed = formatOrderDate(order.createdAt);
  const addr = order.shippingAddress || {};
  const addrLines = [
    addr.fullName,
    [addr.line1, addr.line2].filter(Boolean).join(", "),
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(", "),
    addr.country || "India",
    addr.phone ? `Phone: ${addr.phone}` : "",
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join("<br>");

  const track = trackSteps(order);
  const trackHtml =
    order.paymentStatus === "failed"
      ? ""
      : track.steps
          .map((label, i) => {
            const done = i < track.doneIndex;
            return `<li class="${done ? "is-done" : ""}">${escapeHtml(label)}</li>`;
          })
          .join("");

  const items = (order.items || [])
    .map((line) => {
      const p = line.product;
      const pid = p?._id != null ? String(p._id) : "";
      const name = escapeHtml(p?.name || "Item");
      const img = clientImageUrl(p?.images?.[0] || "");
      const qty = Number(line.quantity) || 0;
      const unit = Number(line.priceAtPurchase) || 0;
      const href = pid ? `product.html?id=${encodeURIComponent(pid)}` : "shop.html";
      const imgTag = img
        ? `<img class="order-line__img" src="${escapeHtml(img)}" alt="">`
        : `<div class="order-line__img" role="img" aria-label=""></div>`;
      return `
        <a class="order-line" href="${href}">
          ${imgTag}
          <div class="order-line__detail">
            <p class="order-line__name">${name}</p>
            <p class="order-line__meta">Qty ${qty} · ₹${unit} each · ₹${unit * qty}</p>
          </div>
        </a>`;
    })
    .join("");

  const payLabel =
    order.paymentStatus === "paid"
      ? "Paid"
      : order.paymentStatus === "failed"
        ? "Failed"
        : "Pending";

  const statusNote = track.message
    ? `<p class="order-card__status-label">${escapeHtml(track.message)}</p>`
    : `<p class="order-card__status-label">Delivery status</p>`;

  return `
    <article class="order-card">
      <div class="order-card__head">
        <div>
          <span>Order placed</span>
          <strong>${placed}</strong>
        </div>
        <div>
          <span>Total</span>
          <strong>₹${Number(order.total) || 0}</strong>
        </div>
        <div>
          <span>Order #</span>
          <strong>${num}</strong>
        </div>
        <div>
          <span>Payment</span>
          <strong><span class="badge-order ${paymentBadgeClass(order.paymentStatus)}">${escapeHtml(payLabel)}</span></strong>
        </div>
      </div>
      <div class="order-card__status-row">
        ${statusNote}
        ${trackHtml ? `<ul class="order-card__track" aria-label="Order progress">${trackHtml}</ul>` : ""}
      </div>
      <div class="order-card__body">
        <div class="order-card__items">${items || "<p>No line items.</p>"}</div>
        <div class="order-card__side">
          <h4>Ship to</h4>
          <div>${addrLines || "—"}</div>
          <div class="order-card__total">
            <span>Order total</span>
            <span>₹${Number(order.total) || 0}</span>
          </div>
        </div>
      </div>
    </article>`;
}

async function loadOrders() {
  const root = document.getElementById("ordersRoot");
  if (!root) return;

  const user = getUser();
  if (!user?.token) {
    root.innerHTML = `
      <div class="orders-empty">
        <p>Sign in to view your orders and delivery status.</p>
        <a class="btn-primary" href="login.html?next=${encodeURIComponent("orders.html")}">Sign in</a>
        <p class="orders-login-hint">New here? <a href="register.html">Create an account</a></p>
      </div>`;
    return;
  }

  root.innerHTML = `<p class="orders-page__sub">Loading your orders…</p>`;

  try {
    const res = await fetch(`${API}/orders`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Could not load orders");
    }
    const orders = (Array.isArray(data) ? data : []).filter(
      (o) => o && o.paymentStatus === "paid"
    );
    if (!orders.length) {
      root.innerHTML = `
        <div class="orders-empty">
          <p>You have not placed any orders yet. When you shop with us, your orders and tracking will appear here.</p>
          <a class="btn-primary" href="shop.html">Start shopping</a>
        </div>`;
      return;
    }
    root.innerHTML = orders.map(renderOrder).join("");
  } catch (e) {
    root.innerHTML = `
      <div class="orders-empty">
        <p>${escapeHtml(e.message || "Something went wrong.")}</p>
        <a class="btn-primary" href="shop.html">Back to shop</a>
      </div>`;
  }
}

document.addEventListener("DOMContentLoaded", loadOrders);
