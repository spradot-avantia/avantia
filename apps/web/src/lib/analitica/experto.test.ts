import { beforeEach, describe, expect, it, vi } from "vitest";

const captura = vi.fn();
vi.mock("posthog-node", () => ({ PostHog: class { captureImmediate = captura; } }));
const usuario = vi.fn();
vi.mock("../auth/usuario", () => ({ getUsuarioActual: () => usuario() }));
const ctx = vi.fn();
vi.mock("../creador/tenantActual", () => ({ getCreadorContext: () => ctx() }));
vi.mock("../staff", () => ({ correoEsStaff: async (e: string) => e === "equipo@goavantia.com" }));

async function cargar(clave = "phc_expertos") {
  vi.resetModules();
  vi.stubEnv("POSTHOG_KEY_EXPERTOS", clave);
  vi.stubEnv("ANALITICA_HMAC_SECRET", "secreto-de-prueba-largo");
  return (await import("./experto")).medirExperto;
}

describe("medirExperto", () => {
  beforeEach(() => {
    captura.mockReset();
    usuario.mockResolvedValue({ id: "user-1", email: "ana@ejemplo.cl", nombre: "Ana" });
    ctx.mockResolvedValue({ modo: "sesion", tenant: { id: "tenant-1" } });
  });

  it("envía con id seudónimo, grupo tenant y sin correo ni nombre", async () => {
    const medir = await cargar();
    await medir("curso_publicado", { curso_id: "c1" });
    expect(captura).toHaveBeenCalledTimes(1);
    const e = captura.mock.calls[0][0];
    expect(e.distinctId).toMatch(/^[0-9a-f]{32}$/);
    expect(e.distinctId).not.toContain("user-1");
    expect(e.groups).toEqual({ tenant: "tenant-1" });
    expect(e.properties).toMatchObject({ curso_id: "c1", tenant_id: "tenant-1", $set: { es_staff: false } });
    expect(JSON.stringify(e)).not.toMatch(/ana@ejemplo|Ana/);
  });

  it("marca al staff para poder excluirlo", async () => {
    usuario.mockResolvedValue({ id: "user-2", email: "equipo@goavantia.com", nombre: null });
    const medir = await cargar();
    await medir("pagina_publicada", {});
    expect(captura.mock.calls[0][0].properties.$set).toEqual({ es_staff: true });
  });

  it("no envía nada sin clave, sin sesión o en modo demo", async () => {
    await (await cargar(""))("pagina_publicada", {});
    usuario.mockResolvedValue(null);
    await (await cargar())("pagina_publicada", {});
    usuario.mockResolvedValue({ id: "user-1", email: "a@b.cl", nombre: null });
    ctx.mockResolvedValue({ modo: "demo", tenant: { id: "tenant-1" } });
    await (await cargar())("pagina_publicada", {});
    expect(captura).not.toHaveBeenCalled();
  });

  it("un fallo de PostHog no rompe la acción", async () => {
    captura.mockRejectedValue(new Error("red"));
    const medir = await cargar();
    await expect(medir("curso_publicado", { curso_id: "c1" })).resolves.toBeUndefined();
  });
});