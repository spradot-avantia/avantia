import { describe, expect, it } from "vitest";
import { ARTICULOS, buscarArticulo, formatearFecha } from "./articulos";

describe("artículos del blog", () => {
  it("tienen slugs únicos y en formato URL", () => {
    const slugs = ARTICULOS.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("respetan los largos que muestra Google", () => {
    for (const a of ARTICULOS) {
      expect(a.tituloSeo.length, a.slug).toBeLessThanOrEqual(60);
      expect(a.descripcion.length, a.slug).toBeLessThanOrEqual(160);
    }
  });

  it("tienen fecha AAAA-MM-DD válida", () => {
    for (const a of ARTICULOS) {
      expect(a.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(a.fecha))).toBe(false);
    }
  });

  it("buscarArticulo y formatearFecha", () => {
    expect(buscarArticulo("no-existe")).toBeUndefined();
    expect(formatearFecha("2026-12-15")).toBe("15 de diciembre de 2026");
  });
});
