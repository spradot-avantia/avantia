import { defineConfig } from "@playwright/test";

// Video demo del MVP (B-48). Corre contra Vercel Preview (dev), nunca contra producción.
//   Validar (sin grabar):  npx playwright test -c demo-video/playwright.demo.config.ts
//   Grabar:                GRABAR=1 npx playwright test -c demo-video/playwright.demo.config.ts --headed
// DEMO_CRED = JSON con { email, password } de la creadora ficticia (fuera del repo).
// DEMO_SALIDA = carpeta de videos y marcas (fuera del repo).
// Dominio propio (opcional): DEMO_DOMINIO=finanzasclaras.cl con `npm run start` y
//   node demo-video/proxy-https.mjs <cert.pem> <key.pem>   (ver ese archivo).
const grabar = process.env.GRABAR === "1";
const dominio = process.env.DEMO_DOMINIO;

export default defineConfig({
  testDir: ".",
  testMatch: /demo\.spec\.ts$/,
  timeout: grabar ? 15 * 60_000 : 5 * 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: process.env.DEMO_SALIDA ? `${process.env.DEMO_SALIDA}/resultados` : "test-results-demo",
  use: {
    locale: "es-CL",
    timezoneId: "America/Santiago",
    colorScheme: "light",
    trace: grabar ? "off" : "retain-on-failure",
    screenshot: grabar ? "off" : "only-on-failure",
    launchOptions: {
      slowMo: grabar ? 120 : 0,
      // Dominio propio en local: Chromium resuelve DEMO_DOMINIO:443 al proxy HTTPS local (puerto
      // DEMO_PROXY_PUERTO, por defecto 8443). El certificado del proxy se instala como raíz de
      // confianza del usuario de Windows (así la barra de direcciones no dice «No seguro» en OBS).
      // El resto de los hosts (panel en Preview, Mercado Pago) se resuelve normal.
      // Validando (sin grabar) no hace falta la confianza: se ignoran los errores de certificado.
      args: dominio
        ? [
            `--host-resolver-rules=MAP ${dominio}:443 127.0.0.1:${process.env.DEMO_PROXY_PUERTO ?? "8443"}`,
            ...(grabar ? [] : ["--ignore-certificate-errors"]),
          ]
        : [],
      // Grabando con OBS: sin la barra «Chrome está siendo controlado por software de prueba».
      ...(grabar ? { ignoreDefaultArgs: ["--enable-automation"] } : {}),
    },
  },
});
