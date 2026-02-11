const express = require("express");
const cors = require("cors");

const app = express();

const PORT = process.env.BACKEND_PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "Backend running" });
});

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
