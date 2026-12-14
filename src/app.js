const express = require("express");
const path = require("node:path");

const { createGeminiRouter } = require("./gemini");

function createApp(options = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "chronomatryca-api"
    });
  });
  app.use("/api", createGeminiRouter(options));

  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    const status = Number(error.status || error.statusCode);
    res.status(status === 413 ? 413 : status === 400 ? 400 : 500).json({
      error: status === 413
        ? "Żądanie jest zbyt duże."
        : status === 400
          ? "Nieprawidłowe żądanie JSON."
          : "Wystąpił błąd serwera."
    });
  });

  app.use((_req, res) => {
    res.status(404).json({
      error: "Not found"
    });
  });

  return app;
}

const app = createApp();
app.createApp = createApp;

module.exports = app;
