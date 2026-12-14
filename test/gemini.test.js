const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const { createApp } = require("../src/app");

test("GET /api/status reports whether Gemini is configured", async () => {
  const app = createApp({ apiKey: "" });
  const response = await request(app).get("/api/status");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    configured: false,
    service: "chronomatryca-api"
  });
});

test("POST /api/generate validates prompt before calling Gemini", async () => {
  let called = false;
  const app = createApp({
    apiKey: "test-key",
    fetchImpl: async () => { called = true; }
  });
  const response = await request(app).post("/api/generate").send({ prompt: " " });

  assert.equal(response.status, 400);
  assert.equal(called, false);
});

test("POST /api/generate proxies Gemini text without exposing the API key", async () => {
  let upstreamRequest;
  const app = createApp({
    apiKey: "test-key",
    fetchImpl: async (url, options) => {
      upstreamRequest = { url, options };
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: "Spokojna odpowiedź." }] } }]
        })
      };
    }
  });
  const response = await request(app)
    .post("/api/generate")
    .send({ prompt: "Zinterpretuj tę chwilę." });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { text: "Spokojna odpowiedź." });
  assert.match(upstreamRequest.url, /gemini-2\.5-flash:generateContent$/);
  assert.equal(upstreamRequest.options.headers["x-goog-api-key"], "test-key");
  assert.equal(response.text.includes("test-key"), false);
});

test("POST /api/generate reports missing server configuration", async () => {
  const app = createApp({ apiKey: "" });
  const response = await request(app).post("/api/generate").send({ prompt: "Test" });

  assert.equal(response.status, 503);
  assert.match(response.body.error, /GEMINI_API_KEY/);
});
