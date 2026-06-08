import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyInstance } from "fastify";
import { z } from "zod";
import { validateCardNumber } from "./validation.js";

// Zod validates the request shape only. Business rules (length, Luhn, etc.)
// live in validateCardNumber so whitespace-only input still reaches it.
const requestSchema = z.object({ cardNumber: z.string() });

export type BuildAppOptions = {
  staticDir?: string;
};

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ bodyLimit: 2048, logger: false });

  app.setErrorHandler((_error, _request, reply) => {
    // The only expected errors here are malformed JSON bodies.
    return reply.status(400).send({ error: "INVALID_REQUEST_BODY" });
  });

  app.get("/health", async () => ({ ok: true }));

  app.post("/api/validate-card", async (request, reply) => {
    reply.header("Cache-Control", "no-store");

    const parsed = requestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "INVALID_REQUEST_BODY" });
    }

    return validateCardNumber(parsed.data.cardNumber);
  });

  if (options.staticDir) {
    app.register(fastifyStatic, {
      root: options.staticDir,
      prefix: "/",
      wildcard: false
    });

    // Serve index.html for client-side routes; keep /api/* returning JSON 404s.
    app.setNotFoundHandler((request, reply) => {
      const url = request.raw.url ?? "";
      if (url.startsWith("/api/") || (request.method !== "GET" && request.method !== "HEAD")) {
        return reply.status(404).send({ error: "NOT_FOUND" });
      }
      return reply.sendFile("index.html");
    });
  }

  return app;
}
