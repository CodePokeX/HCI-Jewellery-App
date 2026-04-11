import crypto from "crypto";
import Razorpay from "razorpay";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

function shippingForSubtotal(subtotal) {
  return subtotal >= 5000 ? 0 : 99;
}

async function computeCartTotals(items) {
  if (!Array.isArray(items) || !items.length) return null;

  const ids = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: ids } });

  let subtotal = 0;
  const lineDetails = [];

  for (const item of items) {
    const p = products.find((x) => x._id.toString() === String(item.product));
    if (!p) return null;
    const qty = Math.max(1, Number(item.quantity) || 1);
    const line = p.price * qty;
    subtotal += line;
    lineDetails.push({
      product: p._id,
      quantity: qty,
      priceAtPurchase: p.price,
    });
  }

  const shipping = shippingForSubtotal(subtotal);
  const total = subtotal + shipping;
  return { subtotal, shipping, total, lineDetails };
}

export const createPaymentOrder = async (req, res) => {
  try {
    const { shippingAddress, items } = req.body;

    if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.pincode) {
      return res.status(400).json({ message: "Please complete your delivery address." });
    }
    if (!items?.length) {
      return res.status(400).json({ message: "Your bag is empty." });
    }

    const computed = await computeCartTotals(items);
    if (!computed) {
      return res.status(400).json({ message: "One or more products are no longer available." });
    }

    const { subtotal, shipping, total, lineDetails } = computed;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return res.status(503).json({
        message:
          "Payment gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the server .env file (Razorpay Dashboard → API Keys).",
      });
    }

    const amountPaise = Math.round(total * 100);
    if (amountPaise < 100) {
      return res.status(400).json({ message: "Order total is too small to pay online." });
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const receipt = `rcpt_${Date.now().toString(36)}`;
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes: {
        userId: String(req.user._id),
      },
    });

    const orderNumber = `TAA-${Date.now().toString(36).toUpperCase()}`;

    const order = await Order.create({
      user: req.user._id,
      items: lineDetails,
      subtotal,
      shipping,
      total,
      amountPaise,
      currency: "INR",
      shippingAddress: {
        fullName: shippingAddress.fullName,
        phone: shippingAddress.phone,
        line1: shippingAddress.line1,
        line2: shippingAddress.line2 || "",
        city: shippingAddress.city,
        state: shippingAddress.state,
        pincode: shippingAddress.pincode,
        country: shippingAddress.country || "India",
      },
      paymentStatus: "pending",
      razorpayOrderId: rzpOrder.id,
      orderNumber,
    });

    res.status(201).json({
      keyId,
      amount: amountPaise,
      currency: "INR",
      razorpayOrderId: rzpOrder.id,
      dbOrderId: order._id,
      orderNumber,
      subtotal,
      shipping,
      total,
      prefill: {
        email: req.user.email,
        name: shippingAddress.fullName || "",
        contact: shippingAddress.phone || "",
      },
    });
  } catch (err) {
    console.error("createPaymentOrder", err);
    const msg =
      err?.error?.description ||
      err?.message ||
      "Could not start payment. Try again in a moment.";
    res.status(500).json({ message: msg });
  }
};

export const verifyRazorpayPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, dbOrderId } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !dbOrderId) {
      return res.status(400).json({ message: "Missing payment details." });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(503).json({ message: "Payment verification is not configured." });
    }

    const order = await Order.findById(dbOrderId);
    if (!order || String(order.user) !== String(req.user._id)) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.paymentStatus === "paid") {
      return res.json({ success: true, order, alreadyPaid: true });
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected = crypto.createHmac("sha256", keySecret).update(body).digest("hex");

    if (expected !== razorpay_signature) {
      return res.status(400).json({ message: "Payment could not be verified." });
    }

    if (order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ message: "Payment does not match this order." });
    }

    order.paymentStatus = "paid";
    order.razorpayPaymentId = razorpay_payment_id;
    order.paidAt = new Date();
    await order.save();

    res.json({ success: true, order });
  } catch (err) {
    console.error("verifyRazorpayPayment", err);
    res.status(500).json({ message: "Verification failed." });
  }
};

export const getCheckoutOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      "items.product",
      "name images price"
    );

    if (!order || String(order.user) !== String(req.user._id)) {
      return res.status(404).json({ message: "Order not found." });
    }

    res.json(order);
  } catch {
    res.status(404).json({ message: "Order not found." });
  }
};
