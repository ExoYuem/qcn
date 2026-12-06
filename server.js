const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());

const API_KEY = process.env.API_KEY;

// Main QCN website
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Admin dashboard
app.get(["/admin", "/admi"], (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

// Keep API test endpoint
app.get("/test", (req, res) => {
  if (!API_KEY) {
    return res.status(500).json({ error: "API_KEY not configured" });
  }

  if (req.headers.authorization !== `Bearer ${API_KEY}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  res.json({ success: true, message: "API connected!" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`QCN website running on port ${PORT}`);
});
