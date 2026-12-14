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
variable. Set `CHRONOMATRYCA_API_BASE_URL` to the base URL of the Chronomatryca API.
Never commit the actual key. In production, set secrets and environment variables
through the hosting platform's configuration.

## Health check

`GET /health`

```json
{
  "status": "ok",
  "service": "chronomatryca-api"
}
```
