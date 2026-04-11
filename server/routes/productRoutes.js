import express from "express";
import {
  getProducts,
  getSingleProduct,
  createProduct
} from "../controllers/productController.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/:id", getSingleProduct);
router.post("/", createProduct);

export default router;