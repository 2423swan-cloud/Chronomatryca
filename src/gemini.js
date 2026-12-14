const crypto = require("node:crypto");
const express = require("express");

const HOUR_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 10;
const MAX_PROMPT_LENGTH = 28000;

function createGeminiRouter({
  apiKey = process.env.GEMINI_API_KEY || "",
  model = process.env.GEMINI_MODEL || "gemini-2.5-flash",
  fetchImpl = globalThis.fetch,
  now = Date.now
} = {}) {
  const router = express.Router();
  const usage = new Map();
  let lastCleanup = 0;

  router.get("/status", (_req, res) => {
    res.set("Cache-Control", "no-store").json({
      configured: Boolean(apiKey),
      service: "chronomatryca-api"
    });
  });

  router.post("/generate", async (req, res) => {
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
      return res.status(400).json({
        error: `Podpowiedź musi zawierać od 1 do ${MAX_PROMPT_LENGTH} znaków.`
      });
    }
    if (!apiKey) {
      return res.status(503).json({
        error: "Usługa Gemini nie jest skonfigurowana. Dodaj GEMINI_API_KEY po stronie serwera."
      });
    }

    const timestamp = now();
    const windowStart = Math.floor(timestamp / HOUR_MS) * HOUR_MS;
    const clientKey = crypto.createHmac("sha256", apiKey)
      .update(String(req.ip || "unknown"))
      .digest("hex");
    const clientUsage = usage.get(clientKey);
    if (clientUsage?.windowStart === windowStart &&
        clientUsage.requestCount >= MAX_REQUESTS_PER_HOUR) {
      return res.status(429).json({
        error: "Wykorzystano limit 10 zapytań na godzinę. Spróbuj ponownie później."
      });
    }

    usage.set(clientKey, {
      windowStart,
      requestCount: clientUsage?.windowStart === windowStart
        ? clientUsage.requestCount + 1
        : 1
    });
    if (timestamp - lastCleanup >= HOUR_MS) {
      lastCleanup = timestamp;
      for (const [key, entry] of usage) {
        if (entry.windowStart < windowStart) usage.delete(key);
      }
    }

    let response;
    try {
      response = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: "Przygotuj krótką, życzliwą interpretację do refleksji na podstawie podanego czasu i pytania. Nie przedstawiaj jej jako przepowiedni ani porady eksperckiej."
              }]
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 512 }
          }),
          signal: AbortSignal.timeout(45000)
        }
      );
    } catch {
      return res.status(502).json({ error: "Nie udało się połączyć z usługą Gemini." });
    }

    if (!response.ok) {
      const message = response.status === 429
        ? "Osiągnięto limit usługi Gemini. Spróbuj ponownie później."
        : "Usługa Gemini nie mogła przetworzyć żądania.";
      return res.status(502).json({ error: message });
    }

    let result;
    try {
      result = await response.json();
    } catch {
      return res.status(502).json({ error: "Usługa Gemini zwróciła nieprawidłową odpowiedź." });
    }

    const candidate = result.candidates?.[0];
    if (!candidate ||
        (candidate.finishReason &&
          !["STOP", "FINISH_REASON_UNSPECIFIED"].includes(candidate.finishReason))) {
      return res.status(502).json({ error: "Usługa Gemini nie zwróciła kompletnej odpowiedzi." });
    }

    const text = (candidate.content?.parts || [])
      .filter(part => !part.thought && typeof part.text === "string")
      .map(part => part.text)
      .join("")
      .trim();
    if (!text) {
      return res.status(502).json({ error: "Usługa Gemini nie zwróciła tekstowej odpowiedzi." });
    }

    return res.json({ text });
  });

  return router;
}

module.exports = { createGeminiRouter };
