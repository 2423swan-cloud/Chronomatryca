# Chronomatryca API

Minimal Express REST API.

## Run

```sh
npm install
cp .env.example .env
# Set GEMINI_API_KEY in .env
npm start
```

The API listens on `http://localhost:3000` by default. Set `PORT` to use another port.
The server loads `.env` at startup; `GEMINI_API_KEY` is available as an environment
variable. Never commit the actual key. In production, set it through the hosting
platform's secret/environment-variable settings.

## Health check

`GET /health`

```json
{
  "status": "ok",
  "service": "chronomatryca-api"
}
```
