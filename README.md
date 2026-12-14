# Chronomatryca API

Minimal Express REST API.

## Run

```sh
npm install
npm start
```

The API listens on `http://localhost:3000` by default. Set `PORT` to use another port.

## Health check

`GET /health`

```json
{
  "status": "ok",
  "service": "chronomatryca-api"
}
```
