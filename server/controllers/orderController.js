import Order from "../models/Order.js";

export const createOrder = async (req, res) => {
  try {
    const { items, total } = req.body;

    const order = await Order.create({
      user: req.user._id,
      items,
      total,
      subtotal: total,
      shipping: 0,
      paymentStatus: "paid",
      orderNumber: `LEG-${Date.now().toString(36)}`.toUpperCase(),
    });

    res.status(201).json(order);
  } catch {
    res.status(500).json({ message: "Order failed" });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
      paymentStatus: "paid",
    })
      .sort({ createdAt: -1 })
      .populate("items.product", "name images price");
    res.json(orders);
  } catch {
    res.status(500).json({ message: "Could not load orders" });
  }
};