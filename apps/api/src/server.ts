import path from "node:path";
import { buildApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const staticDir =
  process.env.NODE_ENV === "production"
    ? path.resolve(process.cwd(), process.env.STATIC_DIR ?? "public")
    : undefined;

const app = buildApp({ staticDir });

try {
  await app.listen({ host: "0.0.0.0", port });
} catch (error) {
  console.error("Failed to start server", error);
  process.exit(1);
}
