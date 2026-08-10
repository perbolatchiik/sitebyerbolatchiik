const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const LOG_FILE = path.join(__dirname, "responses.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// "Иә" түймесі басылған сәтте (тек лог үшін, сайттың жұмысына қажет емес)
app.post("/api/agree", (req, res) => {
  const entry = { time: new Date().toISOString() };

  let log = [];
  try {
    log = JSON.parse(fs.readFileSync(LOG_FILE, "utf8"));
  } catch (err) {
    log = [];
  }

  log.push(entry);

  try {
    fs.writeFileSync(LOG_FILE, JSON.stringify(log, null, 2));
  } catch (err) {
    // диск жазуы сәтсіз болса да, сайт жұмысын тоқтатпаймыз
  }

  res.json({ ok: true });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Сервер қосылды: http://localhost:${PORT}`);
});
