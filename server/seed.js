import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "./models/Product.js";

// IMPORT YOUR DATA
import PRODUCTS from "./data.js";

dotenv.config();

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    // ❌ Clear old data
    await Product.deleteMany();

    // ✅ Insert new data
    const formatted = PRODUCTS.map(p => {
      const { id, ...rest } = p; // remove frontend id
      return rest;
    });

    await Product.insertMany(formatted);

    console.log("Data seeded successfully!");
    process.exit();

  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedDB();