const express = require("express");
const path = require("path");

const app = express();
const ROOT = __dirname;

app.use(express.static(ROOT));

app.get("/", (req, res) => {
  res.sendFile(path.join(ROOT, "index.html"));
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(ROOT, "admin.html"));
});

app.get("/admi", (req, res) => {
  res.sendFile(path.join(ROOT, "admin.html"));
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("QCN website running on port " + PORT);
});
