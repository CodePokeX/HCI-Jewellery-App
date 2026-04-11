import express from "express";
import {
  createPaymentOrder,
  verifyRazorpayPayment,
  getCheckoutOrder,
} from "../controllers/checkoutController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/create-payment", protect, createPaymentOrder);
router.post("/verify", protect, verifyRazorpayPayment);
router.get("/order/:id", protect, getCheckoutOrder);

export default router;
