const express = require("express");

const app = express();

app.disable("x-powered-by");
app.use(express.json());

app.get("/", (req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Chronomatryca API</title>
    <style>
      body {
        max-width: 640px;
        margin: 0 auto;
        padding: 48px 24px;
        font-family: system-ui, sans-serif;
        color: #172033;
        background: #f6f8fb;
      }
      main {
        padding: 32px;
        border: 1px solid #dce3ed;
        border-radius: 12px;
        background: white;
      }
      a { color: #2457b3; }
    </style>
  </head>
  <body>
    <main>
      <h1>Chronomatryca API</h1>
      <p>The service is running.</p>
      <p><a href="/health">Check service health</a></p>
    </main>
  </body>
</html>`);
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "chronomatryca-api"
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: "Not found"
  });
});

module.exports = app;
