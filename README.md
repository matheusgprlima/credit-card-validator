# Credit Card Validator

Small full-stack app for validating credit card numbers with the Luhn checksum.

The frontend collects the input and displays the result. The backend owns all validation.

## Tech Stack

- React + Vite + TypeScript
- Node.js + Fastify + TypeScript
- Zod
- Vitest + React Testing Library
- pnpm
- Railway

## Run Locally

```bash
pnpm install
pnpm dev
```

The web app runs on http://localhost:5173 and proxies `/api` to the API on http://localhost:3000.

## Test

```bash
pnpm test
pnpm typecheck
pnpm build
```

To run the production build locally (API serving the built web app):

```bash
pnpm build
pnpm start
```

## Deploy to Railway

This app deploys as one Railway service using the root `Dockerfile`. `railway.json` pins the Dockerfile builder and the `/health` healthcheck, so no dashboard configuration is required.

Required behavior:

- `GET /` → React app
- `GET /health` → health check
- `POST /api/validate-card` → validation API

In production the Docker build compiles the web app and Fastify serves it from `apps/web/dist` (overridable via `STATIC_DIR`). `/api/*` and `/health` stay API-only; any other route falls back to the React `index.html`.

No database or secrets are required. The server uses Railway's `PORT` environment variable and binds to `0.0.0.0`.

## API

`POST /api/validate-card`

Request:

```json
{ "cardNumber": "4111 1111 1111 1111" }
```

Valid response:

```json
{ "valid": true }
```

Invalid response:

```json
{ "valid": false, "reason": "LUHN_CHECK_FAILED" }
```

Malformed request:

```json
{ "error": "INVALID_REQUEST_BODY" }
```

A malformed body returns 400. A well-formed request with an invalid card number returns 200 with `valid: false`.

## Design Notes

Validation is backend-only. The frontend does not implement Luhn, length checks, or invalid-character checks — it only sends the user's input to the API and renders the result.

The backend normalizes spaces, tabs, line breaks, and hyphens, checks basic input rules, rejects all-zero values, and then applies the Luhn checksum. Zod validates the request shape only, so whitespace-only input still reaches the validator and returns `EMPTY_INPUT`.

The API does not store, log, or return the submitted card number.

## Limitations

This app only validates the number format and checksum. It does not prove that a real card exists, identify the card brand, store card data, or process payments.
