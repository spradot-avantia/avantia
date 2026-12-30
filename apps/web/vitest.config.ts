import { createRequire } from "node:module";
import { defineConfig } from "vitest/config";

// `server-only` lo resuelve Next en el build; en Vitest se usa su módulo vacío.
const serverOnly = createRequire(import.meta.url).resolve("next/dist/compiled/server-only/empty.js");

// Los E2E de Playwright viven en e2e/ y se corren con `npm run test:e2e`.
export default defineConfig({ resolve: { alias: { "server-only": serverOnly } }, test: { exclude: ["**/node_modules/**", "e2e/**", "demo-video/**", ".next/**"] } });
