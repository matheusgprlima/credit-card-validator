import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildApp } from "./app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 3000);

const staticDir =
  process.env.NODE_ENV === "production"
    ? process.env.STATIC_DIR
      ? path.resolve(process.env.STATIC_DIR)
      : path.resolve(__dirname, "../../web/dist")
    : undefined;

if (staticDir && !existsSync(staticDir)) {
  console.warn(`Static directory not found: ${staticDir} (the client will not be served)`);
}

const app = buildApp({ staticDir });

try {
  await app.listen({ host: "0.0.0.0", port });
} catch (error) {
  console.error("Failed to start server", error);
  process.exit(1);
}
