import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

const app = buildApp();

async function postCard(body: unknown) {
  return app.inject({
    method: "POST",
    url: "/api/validate-card",
    payload: body as object
  });
}

describe("app", () => {
  it("GET /health returns ok", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true });
  });

  it("returns { valid: true } for a valid card", async () => {
    const response = await postCard({ cardNumber: "4111 1111 1111 1111" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ valid: true });
  });

  it("returns { valid: false, reason } for an invalid checksum", async () => {
    const response = await postCard({ cardNumber: "4111111111111112" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ valid: false, reason: "LUHN_CHECK_FAILED" });
  });

  it("returns validation reasons for well-formed invalid input", async () => {
    const whitespace = await postCard({ cardNumber: " \t\n " });
    expect(whitespace.statusCode).toBe(200);
    expect(whitespace.json()).toEqual({ valid: false, reason: "EMPTY_INPUT" });

    const invalidCharacters = await postCard({ cardNumber: "4111x11111111111" });
    expect(invalidCharacters.statusCode).toBe(200);
    expect(invalidCharacters.json()).toEqual({ valid: false, reason: "INVALID_CHARACTERS" });
  });

  it("returns 400 for malformed request bodies", async () => {
    const missing = await postCard({ notCardNumber: 123 });
    expect(missing.statusCode).toBe(400);
    expect(missing.json()).toEqual({ error: "INVALID_REQUEST_BODY" });

    const nonString = await postCard({ cardNumber: 4111111111111111 });
    expect(nonString.statusCode).toBe(400);
    expect(nonString.json()).toEqual({ error: "INVALID_REQUEST_BODY" });
  });

  it("returns 400, not 500, for malformed JSON", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/validate-card",
      headers: { "content-type": "application/json" },
      payload: '{"cardNumber":'
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "INVALID_REQUEST_BODY" });
  });
});
