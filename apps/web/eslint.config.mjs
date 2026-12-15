import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

// Equivale al antiguo .eslintrc.json ("next/core-web-vitals"); Next 16 quitó `next lint` (ADR 050).
export default defineConfig([
  ...nextVitals,
  {
    // Reglas que llegaron con eslint-plugin-react-hooks v7 y Next 16 y que antes no corrían.
    // Se apagan para que la migración no cambie comportamiento; corregirlas es B-62.
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/error-boundaries": "off",
      // Los <a> internos son a propósito (recarga completa entre host de panel y de academia).
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "test-results*/**", "demo-video/test-results-demo/**", "playwright-report/**"]),
]);
