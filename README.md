# Chronomatryca

Chronomatryca to lekka aplikacja webowa z API Gemini. Wybierz moment, dodaj
pytanie i wygeneruj krótką interpretację do refleksji. Aplikacja nie zapisuje
pytania ani odpowiedzi po stronie serwera.

## Uruchomienie

```bash
npm install
cp .env.example .env
# Wpisz swój klucz Gemini do .env
npm start
```

Aplikacja działa domyślnie pod `http://localhost:3000`. Możesz zmienić port
zmienną `PORT`. Klucz Gemini jest używany wyłącznie przez serwer i nie trafia
do przeglądarki. Nie commituj pliku `.env`; w produkcji skonfiguruj sekret
`GEMINI_API_KEY` w środowisku hostingu. `GEMINI_MODEL` jest opcjonalny.
Aplikację można zainstalować jako PWA z menu przeglądarki; działa też offline
w zakresie interfejsu (generowanie wymaga połączenia z API).

Bez skonfigurowanego klucza strona i API statusu nadal działają, ale generowanie
interpretacji odpowie komunikatem o braku konfiguracji.

## Health check

`GET /health` lub `GET /api/status`

```json
{
  "configured": true,
  "service": "chronomatryca-api"
}
```

Generowanie odbywa się przez `POST /api/generate` z JSON-em `{ "prompt": "..." }`.
Publiczny endpoint ogranicza się do 10 zapytań na godzinę z jednego adresu IP.
