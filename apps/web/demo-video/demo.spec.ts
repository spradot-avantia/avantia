// Recorrido del video demo (B-48) contra Vercel Preview. Una prueba por escena, en serie.
// Sin GRABAR: valida el flujo (el pago se reemplaza por activar la inscripción).
// Con GRABAR=1 (--headed): graba un video por escena y espera a que el pago en Mercado
// Pago se complete a mano (login del comprador de prueba).
import { devices, expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  ACADEMIA, ALUMNO, CURSO, PANEL, PRECIO, QUIZ, SUBDOMINIO, VIDEO_LECCION,
  ESTUDIO_SEG, academia, activarSinPago, asignarDominioPropio, borrarAlumno, completarModulosRestantes, credencialesCreadora, cursoDemo,
  limpiarAcademia, sembrarAlumnosDeFondo, urlConfirmacion,
} from "./datos-demo";

const GRABAR = process.env.GRABAR === "1";
const SALIDA = process.env.DEMO_SALIDA ?? path.join(__dirname, "..", "test-results-demo");
const ESTADO_CREADORA = path.join(SALIDA, "estado-creadora.json");
const ESCRITORIO = { width: 1920, height: 1080 };
const MOVIL = { width: 390, height: 844 };

test.describe.configure({ mode: "serial" });

// Marcas de tiempo por escena (para cortar en la edición).
const marcas: Record<string, { t: number; hito: string }[]> = {};
let inicioEscena = 0;
const marca = (escena: string, hito: string) => {
  const t = +((Date.now() - inicioEscena) / 1000).toFixed(2);
  (marcas[escena] ??= []).push({ t, hito });
  if (process.env.DEMO_TRAZA) console.log(`[${escena}] ${t}s ${hito}`);
};
test.beforeEach(() => { inicioEscena = Date.now(); });
test.afterAll(() => { mkdirSync(SALIDA, { recursive: true }); writeFileSync(path.join(SALIDA, "marcas.json"), JSON.stringify(marcas, null, 2)); });

// Grabando con OBS se captura la ventana real de Chrome (con su barra de direcciones), así que la
// página debe calzar con la ventana: escritorio maximizado sin viewport fijo, y el celular en una
// ventana angosta (Chrome no baja de ~500 px de ancho) con la página del tamaño de su interior.
// Ventana del celular: 500 px de ancho, centrada y con todo el alto disponible de la pantalla.
let VENTANA_MOVIL = { left: 0, top: 0, width: 500, height: 840 };
let interiorMovil: { width: number; height: number } | null = null;

async function ventana(page: Page, bounds: { left?: number; top?: number; width?: number; height?: number; windowState?: "normal" | "maximized" }) {
  const s = await page.context().newCDPSession(page);
  const { windowId } = await s.send("Browser.getWindowForTarget");
  await s.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
  await s.send("Browser.setWindowBounds", { windowId, bounds });
  await s.detach();
}
/** Mide el interior de la ventana móvil una vez (sin emulación) para usarlo como viewport. */
async function medirInteriorMovil(browser: Browser) {
  if (interiorMovil) return interiorMovil;
  const c = await browser.newContext({ viewport: null });
  const p = await c.newPage();
  const pantalla = await p.evaluate(() => ({ w: screen.availWidth, h: screen.availHeight }));
  VENTANA_MOVIL = { left: Math.round((pantalla.w - 500) / 2), top: 0, width: 500, height: pantalla.h };
  await ventana(p, VENTANA_MOVIL);
  await p.waitForTimeout(400);
  interiorMovil = await p.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  await c.close();
  return interiorMovil;
}

/** Contexto por escena: escritorio 1080p o móvil 390 px; grabando, ajustado a la ventana para OBS. */
// DEMO_VIDEO_PW=1: el video lo graba Playwright (no OBS): viewport fijo y sin acomodar ventanas.
const VIDEO_PW = GRABAR && process.env.DEMO_VIDEO_PW === "1";
const OBS = GRABAR && !VIDEO_PW;

async function abrir(browser: Browser, tipo: "escritorio" | "movil", escena: string, conSesionCreadora = false) {
  const movil = tipo === "movil";
  const vpMovil = OBS && movil ? await medirInteriorMovil(browser) : MOVIL;
  const context = await browser.newContext({
    locale: "es-CL",
    timezoneId: "America/Santiago",
    colorScheme: "light",
    viewport: movil ? vpMovil : OBS ? null : ESCRITORIO,
    // Identidad de navegador móvil: sin ella, Mercado Pago sirve su checkout de escritorio.
    ...(movil ? { deviceScaleFactor: 3, isMobile: true, userAgent: devices["Pixel 7"].userAgent } : {}),
    ...(conSesionCreadora ? { storageState: ESTADO_CREADORA } : {}),
    // Con OBS no hace falta el video de Playwright, y cerrarlo al final de cada escena tarda (codifica todo).
    ...(VIDEO_PW ? { recordVideo: { dir: path.join(SALIDA, escena), size: movil ? vpMovil : ESCRITORIO } } : {}), // Playwright no escala hacia arriba: tamaño = viewport, o queda gris.
  });
  const page = await context.newPage();
  if (GRABAR) {
    if (OBS) await ventana(page, movil ? VENTANA_MOVIL : { windowState: "maximized" });
    await page.addInitScript({ path: path.join(__dirname, "cursor.js") });
  }
  return { context, page };
}
async function clic(page: Page, loc: Locator, timeout?: number) {
  if (GRABAR) {
    await loc.scrollIntoViewIfNeeded({ timeout });
    const b = await loc.boundingBox({ timeout });
    if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 });
  }
  await loc.click({ timeout });
}
/** Input del código de seguridad, sea en la página o dentro del iframe de secure fields. */
async function campoCvv(page: Page): Promise<Locator | null> {
  const sel = 'input[name*="security" i], input[id*="security" i], input[autocomplete="cc-csc"], input[name*="cvv" i]';
  for (const f of page.frames()) {
    const l = f.locator(sel).first();
    if (await l.isVisible().catch(() => false)) return l;
  }
  return null;
}
/**
 * Checkout de Mercado Pago sin intervención (comprador de prueba en DEMO_MP_USUARIO/CLAVE/CVV/CODIGO,
 * solo variables de entorno). Cada llamada hace a lo más una acción según lo que esté a la vista.
 */
async function pagoAutomatico(page: Page, c: { usuario: string; clave: string; cvv: string; codigo: string }, paso: number) {
  const visible = (l: Locator) => l.first().isVisible().catch(() => false);
  const accion = async (nombre: string, fn: () => Promise<unknown>) => {
    if (process.env.DEMO_TRAZA) console.log(`[mp ${paso}] ${nombre} · ${page.url().slice(0, 90)}`);
    await fn().catch((e) => console.log(`[mp ${paso}] falló ${nombre}: ${String(e).split("\n")[0]}`));
    await page.waitForTimeout(1200);
  };
  if (process.env.DEMO_TRAZA) {
    mkdirSync(SALIDA, { recursive: true });
    await page.screenshot({ path: path.join(SALIDA, `mp-${String(paso).padStart(3, "0")}.png`) }).catch(() => {});
  }
  const boton = (re: RegExp) => page.getByRole("button", { name: re }).or(page.getByRole("link", { name: re }));
  const clave = page.locator('input[type="password"]');
  if (await visible(clave)) {
    if (!(await clave.first().inputValue().catch(() => ""))) return accion("clave", () => escribir(page, clave.first(), c.clave));
    return accion("enviar clave", () => clic(page, boton(/^(Confirmar|Iniciar sesión|Ingresar|Continuar)$/).first(), 3000).catch(() => clave.first().press("Enter")));
  }
  // «Elige un método de verificación»: Contraseña (o E-mail con código si no hay clave).
  const metodo = page.locator(`button[aria-labelledby="${c.clave ? "password" : "email"}_validation-content"]`);
  if (await visible(page.getByText(/Elige un método de verificación/)) && await visible(metodo)) {
    return accion("método", () => clic(page, metodo.first(), 3000));
  }
  const usuario = page.locator('input[name="user_id"], input[autocomplete="username"], input#user_id');
  if (await visible(usuario)) {
    if (!(await usuario.first().inputValue().catch(() => ""))) return accion("usuario", () => escribir(page, usuario.first(), c.usuario));
    return accion("enviar usuario", () => clic(page, boton(/^(Continuar|Siguiente)$/).first(), 3000).catch(() => usuario.first().press("Enter")));
  }
  const codigo = page.locator('input[autocomplete="one-time-code"], input[name*="code" i]');
  if (c.codigo && await visible(codigo)) {
    if (!(await codigo.first().inputValue().catch(() => ""))) return accion("código", () => codigo.first().pressSequentially(c.codigo, { delay: 120 }));
    return accion("enviar código", () => clic(page, boton(/^(Confirmar|Continuar|Validar)$/).first(), 3000));
  }
  const tarjeta = page.getByRole("radio", { name: /Mastercard terminada en 2580/ });
  if (await visible(tarjeta)) {
    if (!(await tarjeta.isChecked().catch(() => false))) return accion("tarjeta", () => clic(page, tarjeta, 3000));
    // El CVV va en un iframe seguro de Mercado Pago (secure fields): se busca el input en los frames.
    const cvv = await campoCvv(page);
    if (cvv && (await cvv.inputValue().catch(() => "")).length < 3) {
      return accion("cvv", async () => {
        const b = await cvv.boundingBox().catch(() => null);
        if (b) await page.mouse.move(b.x + Math.min(b.width / 2, 120), b.y + b.height / 2, { steps: 20 });
        // La barra fija de «Pagar» puede tapar el campo: se enfoca sin clic real.
        await cvv.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
        await cvv.focus({ timeout: 3000 });
        await cvv.pressSequentially(c.cvv, { delay: 150, timeout: 5000 });
      });
    }
    if (!cvv && process.env.DEMO_TRAZA && await visible(page.getByText(/Código de seguridad/))) {
      for (const f of page.frames()) {
        const attrs = await f.locator("input").evaluateAll((els) => els.map((e) => `${e.getAttribute("name")}|${e.id}|${e.getAttribute("autocomplete")}|${e.getAttribute("placeholder")}`)).catch(() => []);
        if (attrs.length) console.log(`[mp ${paso}] frame ${f.url().slice(0, 70)} inputs: ${attrs.join(", ")}`);
      }
    }
    const pagar = page.getByRole("button", { name: "Pagar", exact: true });
    if (await visible(pagar)) return accion("pagar", async () => { await pausa(page, 1200); await clic(page, pagar, 3000).catch(() => {}); await page.waitForTimeout(4000); });
  }
  const entrar = boton(/^(Ingresar|Iniciar sesión|Ingresa con tu cuenta|Ingresar con mi cuenta)$/);
  if (await visible(entrar)) return accion("entrar", () => clic(page, entrar.first(), 3000));
  const volver = boton(/^Volver al sitio|Volver a la tienda/);
  if (await visible(volver)) return accion("volver", () => clic(page, volver.first(), 3000));
  if (process.env.DEMO_TRAZA) {
    const resumen = await page.evaluate(() => [...document.querySelectorAll("input,button,a[role=button]")]
      .filter((e) => (e as HTMLElement).offsetParent)
      .map((e) => `${e.tagName}${(e as HTMLInputElement).name ? "[" + (e as HTMLInputElement).name + "]" : ""}${(e as HTMLInputElement).type ? ":" + (e as HTMLInputElement).type : ""} ${(e.textContent || (e as HTMLInputElement).placeholder || e.getAttribute("aria-label") || "").trim().slice(0, 40)}`)
      .slice(0, 25).join(" | ")).catch(() => "");
    console.log(`[mp ${paso}] (sin acción) ${page.url().slice(0, 90)} :: ${resumen}`);
  }
}
/** Lleva el cursor sobre un elemento sin hacer clic (solo se nota al grabar). */
async function senalar(page: Page, loc: Locator) {
  await expect(loc).toBeVisible({ timeout: 15_000 });
  if (!GRABAR) return;
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  if (b) await page.mouse.move(b.x + Math.min(b.width / 2, 160), b.y + b.height / 2, { steps: 25 });
}
/** Desplazamiento suave con la rueda hasta que el elemento quede a la vista. */
async function desplazarHasta(page: Page, loc: Locator) {
  await expect(loc).toBeAttached({ timeout: 15_000 });
  if (!GRABAR) return loc.scrollIntoViewIfNeeded();
  // Para al llegar arriba o al final de la página (si no, la rueda gira en vacío).
  for (let i = 0, antes = -1; i < 40; i++) {
    const b = await loc.boundingBox();
    const y = await page.evaluate(() => scrollY);
    if ((b && b.y > 0 && b.y < 240) || y === antes) break;
    antes = y;
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(60);
  }
}
async function escribir(page: Page, loc: Locator, texto: string, corto = true) {
  await clic(page, loc);
  await loc.fill("");
  if (GRABAR && corto) await loc.pressSequentially(texto, { delay: 35 });
  else await loc.fill(texto);
}
/** El aviso de medición de la academia tapa media pantalla en móvil: se acepta al entrar. */
async function aceptarMedicion(page: Page) {
  const b = page.getByRole("button", { name: "Aceptar", exact: true });
  if (await b.isVisible({ timeout: 4000 }).catch(() => false)) await clic(page, b);
}
const pausa = (page: Page, ms: number) => (GRABAR ? page.waitForTimeout(ms) : Promise.resolve());

let tenantId = "";
let curso: { id: string; slug: string; estado: string };

test.describe("creadora", () => {
  test("escena 1 · crea su academia", async ({ browser }) => {
    await limpiarAcademia();
    const { context, page } = await abrir(browser, "escritorio", "escena-1");
    const cred = credencialesCreadora();
    await page.goto(`${PANEL}/login`);
    await page.getByRole("textbox", { name: "Correo electrónico" }).fill(cred.email);
    await page.getByRole("textbox", { name: "Contraseña" }).fill(cred.password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 30_000 });
    marca("escena-1", "bienvenida");
    await expect(page.getByText("Ponerle precio a un curso y cobrar con Mercado Pago.")).toBeVisible();
    await pausa(page, 1500);
    // Reintenta: un clic antes de que React hidrate la página no hace nada.
    await expect(async () => {
      await clic(page, page.getByRole("button", { name: "Empezar" }));
      await expect(page.getByRole("heading", { name: "Tu academia", level: 1 })).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
    marca("escena-1", "tu-academia");
    await escribir(page, page.getByRole("textbox", { name: "Nombre de tu academia" }), "Finanzas Claras");
    await escribir(page, page.getByRole("textbox", { name: "Frase(opcional)" }), "Finanzas personales sin enredos");
    await escribir(page, page.getByRole("textbox", { name: "Dirección de tu academia" }), SUBDOMINIO);
    await expect(page.getByRole("status").filter({ hasText: `Disponible: ${SUBDOMINIO}.dev.goavantia.com` })).toBeVisible({ timeout: 15_000 });
    await pausa(page, 800);
    await clic(page, page.getByRole("button", { name: "Continuar" }));
    marca("escena-1", "color");
    await clic(page, page.getByRole("button", { name: "Usar #0F766E" }));
    await pausa(page, 1500);
    await clic(page, page.getByRole("button", { name: "Entrar a mi espacio" }));
    await page.waitForURL((u) => !u.pathname.startsWith("/onboarding"), { timeout: 30_000 });
    marca("escena-1", "espacio");
    await pausa(page, 1500);
    tenantId = (await academia())!.id;
    await asignarDominioPropio(tenantId);
    mkdirSync(SALIDA, { recursive: true });
    await context.storageState({ path: ESTADO_CREADORA });
    await context.close();
  });

  test("escena 2 · arma y publica su curso", async ({ browser }) => {
    const { context, page } = await abrir(browser, "escritorio", "escena-2", true);
    tenantId ||= (await academia())!.id;
    await page.goto(`${PANEL}/cursos/nuevo`);
    marca("escena-2", "crear");
    await clic(page, page.getByRole("button", { name: /Con una estructura sugerida/ }));
    await page.waitForURL(/\/cursos\/[0-9a-f-]{36}\/editar/, { timeout: 30_000 });
    marca("escena-2", "esencial");
    await escribir(page, page.getByRole("textbox", { name: "Título del curso" }), CURSO.titulo);
    await escribir(page, page.getByRole("textbox", { name: "Descripción" }), CURSO.descripcion, false);
    await clic(page, page.getByRole("button", { name: "Siguiente" }));
    await escribir(page, page.getByRole("textbox", { name: "Objetivo 1" }), CURSO.objetivo, false);
    await clic(page, page.getByRole("button", { name: "Siguiente" }));
    marca("escena-2", "estructura");
    const m1 = page.getByRole("textbox", { name: "Nombre del módulo 1" });
    await escribir(page, m1, CURSO.modulo1);
    await m1.blur();
    await clic(page, page.getByRole("button", { name: "+ Agregar lección" }).first());
    const l1 = page.getByRole("textbox", { name: "Título de la lección 1 del módulo 1" });
    await escribir(page, l1, CURSO.leccion1);
    await l1.blur();
    await clic(page, page.getByRole("button", { name: /Editar la lección/ }).first());
    marca("escena-2", "leccion-video");
    await page.waitForURL(/\/modulos\//, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "Lecciones", level: 2 })).toBeVisible();
    const cabecera = page.getByRole("button", { name: new RegExp(`^${CURSO.leccion1} Video`) });
    await expect(cabecera).toBeVisible();
    if ((await cabecera.getAttribute("aria-expanded")) !== "true") await clic(page, cabecera);
    const video = page.getByRole("textbox", { name: "Enlace del video" });
    await escribir(page, video, VIDEO_LECCION, false);
    await escribir(page, page.getByRole("textbox", { name: "Descripción breve(opcional)" }), CURSO.leccion1Desc, false);
    await page.getByRole("textbox", { name: "Descripción breve(opcional)" }).blur();
    await expect(page.getByRole("button", { name: new RegExp(`^${CURSO.leccion1} Video Listo`) })).toBeVisible({ timeout: 15_000 });
    marca("escena-2", "quiz");
    await clic(page, page.getByRole("button", { name: "Agregar quiz" }));
    for (const g of QUIZ) {
      await clic(page, page.getByRole("button", { name: "+ Agregar pregunta" }));
      await escribir(page, page.getByRole("textbox", { name: "Pregunta" }), g.q, false);
      for (const [k, txt] of g.r.entries()) await escribir(page, page.getByRole("textbox", { name: `Respuesta ${"ABC"[k]}` }), txt, false);
      await clic(page, page.getByRole("group", { name: /Respuestas/ }).getByRole("radio").nth(g.c));
      await escribir(page, page.getByRole("textbox", { name: "Explicación(opcional)" }), g.e, false);
      await clic(page, page.getByRole("button", { name: "Listo" }));
    }
    await expect(page.getByText("3 preguntas")).toBeVisible();
    marca("escena-2", "corte-modulos");
    // Corte: los módulos 2 y 3 se completan fuera de cámara.
    curso = await cursoDemo(tenantId);
    await completarModulosRestantes(tenantId, curso.id);
    await page.goto(`${PANEL}/cursos/${curso.id}/editar`);
    marca("escena-2", "acceso");
    await clic(page, page.getByRole("button", { name: "5 Acceso" }));
    await clic(page, page.getByRole("radio", { name: /Cualquiera con el enlace/ }));
    await escribir(page, page.getByRole("textbox", { name: "Precio (CLP)" }), PRECIO);
    await page.getByRole("textbox", { name: "Precio (CLP)" }).blur();
    await pausa(page, 1200);
    marca("escena-2", "publicar");
    await clic(page, page.getByRole("button", { name: "6 Revisar y publicar" }));
    await expect(page.getByText("$19.990")).toBeVisible();
    await clic(page, page.getByRole("button", { name: "Publicar curso" }));
    const confirmar = page.getByRole("dialog").getByRole("button", { name: /Publicar/ });
    if (await confirmar.isVisible({ timeout: 3000 }).catch(() => false)) await clic(page, confirmar);
    await expect.poll(async () => (await cursoDemo(tenantId)).estado, { timeout: 20_000 }).toBe("publicado");
    marca("escena-2", "publicado");
    await pausa(page, 2000);
    curso = await cursoDemo(tenantId);
    await context.close();
    // Fuera de cámara: alumnos de fondo para el Inicio (rótulo «Datos de demostración»).
    await sembrarAlumnosDeFondo(tenantId, curso.id);
  });
});

test.describe("alumno", () => {
  test("escena 3 · se inscribe y paga", async ({ browser }) => {
    tenantId ||= (await academia())!.id;
    curso ??= await cursoDemo(tenantId);
    // Permite repetir esta escena sola (-g "escena 3"): Matías parte sin cuenta.
    await borrarAlumno(tenantId, ALUMNO.correo);
    const { context, page } = await abrir(browser, "movil", "escena-3");
    await page.goto(`${ACADEMIA}/curso/${curso.slug}`);
    marca("escena-3", "ficha");
    await aceptarMedicion(page);
    await expect(page.getByText(/Avantia/i)).toHaveCount(0);
    await pausa(page, 1500);
    await clic(page, page.getByRole("link", { name: "Inscribirme por $19.990" }).first());
    await expect(page).toHaveURL(/\/registro/);
    marca("escena-3", "registro");
    await escribir(page, page.getByLabel("Nombre y apellido"), ALUMNO.nombre);
    await escribir(page, page.getByLabel("Correo"), ALUMNO.correo);
    await escribir(page, page.getByLabel("Contraseña"), ALUMNO.clave);
    await clic(page, page.getByLabel(/Acepto los/));
    await clic(page, page.getByRole("button", { name: "Crear mi cuenta" }));
    await expect(page.getByRole("status")).toContainText("Te enviamos un enlace");
    marca("escena-3", "corte-confirmacion");
    // Corte: el correo de confirmación (no se envía a @demo.invalid) se reemplaza por un token conocido.
    await page.goto(await urlConfirmacion(tenantId, ALUMNO.correo));
    await clic(page, page.getByRole("button", { name: /Confirmar mi correo/ }));
    await expect(page).toHaveURL(/\/mis-cursos/);
    await page.goto(`${ACADEMIA}/curso/${curso.slug}`);
    marca("escena-3", "pagar");
    await clic(page, page.getByRole("button", { name: /^(Pagar|Inscribirme por) \$19\.990$/ }));
    await page.waitForURL(/mercadopago/, { timeout: 30_000 });
    marca("escena-3", "checkout");
    if (GRABAR) {
      // Pago a mano: login del comprador de prueba y tarjeta APRO. La grabación sigue sola.
      // El checkout móvil de Mercado Pago hace navegaciones internas que abortan waitForURL:
      // se consulta la URL hasta volver a la academia.
      // Su botón «Pagar» va en una barra fija al pie, que en pantallas con escalado queda fuera de
      // la ventana: el script lo presiona cuando la tarjeta ya está elegida.
      const retorno = new RegExp(`^${ACADEMIA.replace(/\./g, "\\.")}/pago/retorno`);
      // Espera a que la tarjeta esté elegida y el CVV (si lo pide) tenga 3 dígitos, y deja pasar
      // ESPERA_PAGO ms con todo listo antes de presionar «Pagar» (da tiempo a escribir el CVV a mano).
      // Si algo cambia (p. ej. aparece el CVV), el plazo vuelve a empezar. Reintenta cada 20 s.
      const ESPERA_PAGO = Number(process.env.DEMO_ESPERA_PAGO ?? 10_000);
      let ultimoIntento = 0;
      let listoDesde = 0;
      const auto = process.env.DEMO_MP_USUARIO ? { usuario: process.env.DEMO_MP_USUARIO, clave: process.env.DEMO_MP_CLAVE ?? "", cvv: process.env.DEMO_MP_CVV ?? "123", codigo: process.env.DEMO_MP_CODIGO ?? "" } : null;
      let pasoAuto = 0;
      await expect.poll(async () => {
        if (auto && /mercado(pago|libre)/.test(page.url())) {
          await pagoAutomatico(page, auto, ++pasoAuto);
          return page.url();
        }
        if (page.url().includes("mercadopago")) {
          const tarjeta = page.getByRole("radio", { name: /Mastercard terminada en 2580/ });
          const pagar = page.getByRole("button", { name: "Pagar", exact: true });
          const cvv = page.getByRole("textbox", { name: /Código de seguridad/ });
          const cvvVisible = await cvv.isVisible().catch(() => false);
          const cvvListo = !cvvVisible || (await cvv.inputValue().catch(() => "")).length >= 3;
          const listo = cvvListo && await tarjeta.isChecked().catch(() => false) && await pagar.isVisible().catch(() => false);
          if (!listo) listoDesde = 0;
          else if (!listoDesde) listoDesde = Date.now();
          if (listo && Date.now() - listoDesde >= ESPERA_PAGO && Date.now() - ultimoIntento > 20_000) {
            ultimoIntento = Date.now();
            if (page.url().includes("mercadopago")) await clic(page, pagar, 3000).catch(() => {});
          }
        }
        return page.url();
      }, { timeout: 12 * 60_000, intervals: [1000] }).toMatch(retorno);
      marca("escena-3", "retorno");
      await expect(page.getByRole("heading", { name: "¡Pago aprobado!" })).toBeVisible({ timeout: 30_000 });
      await pausa(page, 2500);
    } else {
      await activarSinPago(tenantId, ALUMNO.correo);
    }
    await context.close();
  });

  test("escena 4 · aprende y repasa", async ({ browser }) => {
    const { context, page } = await abrir(browser, "movil", "escena-4");
    tenantId ||= (await academia())!.id;
    curso ??= await cursoDemo(tenantId);
    await page.goto(`${ACADEMIA}/ingresar`);
    await page.getByLabel("Correo").fill(ALUMNO.correo);
    await page.getByLabel("Contraseña").fill(ALUMNO.clave);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).toHaveURL(/\/mis-cursos/);
    await aceptarMedicion(page);
    await page.goto(`${ACADEMIA}/aprender/${curso.id}`);
    marca("escena-4", "modulo");
    await expect(page.getByRole("heading", { name: CURSO.modulo1 })).toBeVisible({ timeout: 20_000 });
    await pausa(page, 2000);
    await clic(page, page.getByRole("link", { name: "Empezar el módulo" }).or(page.getByRole("button", { name: "Empezar el módulo" })));
    marca("escena-4", "leccion");
    await expect(page.getByRole("heading", { name: CURSO.leccion1 })).toBeVisible({ timeout: 20_000 });
    await pausa(page, 2000);
    // Toca reproducir el video (en la edición se muestra la lección a pantalla completa, en horizontal).
    const video = page.locator("iframe").first();
    if (await video.isVisible().catch(() => false)) {
      await clic(page, video);
      marca("escena-4", "video");
      await pausa(page, 2500);
    }
    // Matías estudia la lección: tiempo activo real (la página lo mide con el mouse en movimiento),
    // para que la creadora vea minutos y no segundos. En la edición este tramo se corta.
    marca("escena-4", "estudio");
    // RastreoLeccion cuenta actividad con scroll, toque o tecla (mover el mouse no cuenta): un
    // desplazamiento corto cada 10 s, como quien lee en el celular.
    for (let s = 0; s < ESTUDIO_SEG; s += 10) {
      await page.evaluate((d) => window.scrollBy(0, d), s % 20 ? -40 : 40);
      await page.waitForTimeout(10_000);
    }
    marca("escena-4", "fin-estudio");
    await clic(page, page.getByRole("button", { name: /Marcar como completada/ }));
    marca("escena-4", "completada");
    await pausa(page, 1500);
    marca("escena-4", "quiz");
    await clic(page, page.getByRole("link", { name: "Hacer el quiz" }));
    // 1 y 2 mal, 3 bien: se ve la explicación de un error y Matías queda en 1 de 3 (< 60 %), así
    // el Inicio de la creadora lo marca como «avanzó rápido sin dominar» (B-55).
    for (const [i, g] of QUIZ.entries()) {
      await expect(page.getByRole("heading", { name: g.q, level: 1 })).toBeVisible({ timeout: 15_000 });
      const opcion = i < 2 ? g.r[1] : g.r[g.c];
      await clic(page, page.getByRole("radio", { name: opcion }));
      await clic(page, page.getByRole("button", { name: "Responder" }));
      await expect(page.getByText(g.e)).toBeVisible({ timeout: 10_000 });
      marca("escena-4", `respuesta-${i + 1}`);
      await pausa(page, 2500);
      await clic(page, page.getByRole("button", { name: /Siguiente|Ver (mi )?resultado|Terminar|Continuar/ }).or(page.getByRole("link", { name: /Siguiente|Ver (mi )?resultado|Terminar|Continuar/ })).first());
    }
    await page.waitForTimeout(1500);
    marca("escena-4", "resultado");
    await pausa(page, 3000);
    await context.close();
  });
});

test.describe("creadora ve quién aprende", () => {
  test("escena 5 · inicio de la creadora", async ({ browser }) => {
    const { context, page } = await abrir(browser, "escritorio", "escena-5", true);
    await page.goto(`${PANEL}/inicio`);
    await expect(page.getByRole("heading", { name: "Hoy en tu academia" })).toBeVisible({ timeout: 30_000 });
    marca("escena-5", "inicio");
    await pausa(page, 2500);
    // Recorrido por el resumen (B-53): KPIs, quién necesita ayuda, temas difíciles y actividad.
    const resumen = page.getByRole("region", { name: "Resumen de tu academia" });
    for (const nombre of ["Dominio medio", "Avance", "Necesitan ayuda"]) {
      await senalar(page, resumen.getByRole("heading", { name: nombre }));
      await pausa(page, 1800);
    }
    marca("escena-5", "ayuda");
    const ayuda = page.getByRole("region", { name: "Necesitan tu ayuda" });
    // Matías: completó el módulo mucho más rápido que la clase y falló el repaso (B-55).
    const matias = ayuda.getByRole("listitem").filter({ hasText: ALUMNO.nombre });
    await expect(matias.getByText(/avanzó rápido sin dominar/)).toBeVisible({ timeout: 15_000 });
    await senalar(page, matias.getByText(/avanzó rápido sin dominar/));
    await pausa(page, 3000);
    await senalar(page, matias.getByRole("link", { name: `Escribirle a ${ALUMNO.nombre}` }));
    await pausa(page, 1500);
    marca("escena-5", "temas");
    await senalar(page, page.getByRole("region", { name: "Temas que cuestan más" }).getByRole("listitem").first());
    await pausa(page, 2500);
    const actividad = page.getByRole("region", { name: "Actividad reciente" });
    await desplazarHasta(page, actividad);
    marca("escena-5", "actividad");
    await expect(actividad.getByText(ALUMNO.nombre).first()).toBeVisible();
    await senalar(page, actividad.getByRole("listitem").first());
    await pausa(page, 2500);
    // «+N actividades» abre Estudiantes con Matías destacado.
    await clic(page, actividad.getByRole("link", { name: new RegExp(`actividad(es)? de ${ALUMNO.nombre}`) }));
    await expect(page).toHaveURL(/\/estudiantes\?alumno=/, { timeout: 20_000 });
    await expect(page.getByText(ALUMNO.nombre).first()).toBeVisible({ timeout: 20_000 });
    marca("escena-5", "estudiante");
    await pausa(page, 2000);
    // Ritmo por módulo de Matías: se abre solo porque viene del Inicio.
    const ritmo = page.locator("#es-destacado").getByText("Ritmo por módulo");
    await senalar(page, ritmo);
    await senalar(page, page.locator("#es-destacado .ea-ritmo__item--alerta"));
    marca("escena-5", "ritmo");
    await pausa(page, 4000);
    await context.close();
  });
});
