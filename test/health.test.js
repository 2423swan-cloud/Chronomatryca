const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");

test("GET / serves the Chronomatryca application", async () => {
  const response = await request(app).get("/");

  assert.equal(response.status, 200);
  assert.match(response.headers["content-type"], /^text\/html/);
  assert.match(response.text, /Chronomatryca/);
  assert.match(response.text, /reflectionForm/);
});

test("PWA manifest and service worker are served", async () => {
  const manifest = await request(app).get("/manifest.webmanifest");
  const worker = await request(app).get("/service-worker.js");

  assert.equal(manifest.status, 200);
  assert.equal(manifest.body.short_name, "Chronomatryca");
  assert.equal(worker.status, 200);
  assert.match(worker.text, /\/api\//);
});

test("GET /health returns service health", async () => {
  const response = await request(app).get("/health");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    status: "ok",
    service: "chronomatryca-api"
  });
});

test("unknown routes return 404", async () => {
  const response = await request(app).get("/does-not-exist");

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: "Not found" });
});
