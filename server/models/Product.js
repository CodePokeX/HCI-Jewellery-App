import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: String,
  category: String,
  subCategory: String,
  gender: String,

  price: Number,
  weight: String,
  material: String,

  images: [String],

  badge: String,
  description: String,
  details: String,

  isBestseller: Boolean,
  isNew: Boolean,
  occasion: String

}, { timestamps: true });

export default mongoose.model("Product", productSchema);