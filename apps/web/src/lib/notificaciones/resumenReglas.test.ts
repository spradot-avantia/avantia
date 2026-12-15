import { describe, expect, it } from "vitest";
import type { FilaInscripcion } from "../creador/inscripciones";
import { armarCorreoResumen } from "./correoResumen";
import { academiasPiloto, armarResumen, asunto, destinatarios, fechaLocal, hayQueAvisar, MAX_POR_GRUPO } from "./resumenReglas";

const AHORA = Date.parse("2026-12-15T12:00:00Z");
const insc = (p: Partial<FilaInscripcion>): FilaInscripcion => ({
  id: "i", alumnoId: "a", nombre: "N", correo: "", cursoId: "c1", cursoTitulo: "Onboarding", precioCentavos: 0,
  estado: "activa", origen: "invitacion", campana: null, creadaEn: "2026-12-01T00:00:00Z", avance: 30, completadas: 1,
  totalLecciones: 4, xp: 0, dominio: null, ultimaActividad: "2026-12-14T20:00:00Z", sinActividad: false, pago: null, modulos: [], avanceSinDominio: null, ...p,
});
const SIN_EXTRA = { temas: [], porRevisar: 0 };

describe("armarResumen", () => {
  it("separa a quien nunca entró (tras 2 días de gracia) de quien se está yendo", () => {
    const r = armarResumen(
      [
        insc({ id: "1", alumnoId: "a1", nombre: "Ana", ultimaActividad: null, sinActividad: true, creadaEn: "2026-12-10T00:00:00Z" }),
        insc({ id: "2", alumnoId: "a2", nombre: "Recién", ultimaActividad: null, sinActividad: true, creadaEn: "2026-12-14T15:00:00Z" }),
        insc({ id: "3", alumnoId: "a3", nombre: "Luis", ultimaActividad: "2026-12-01T00:00:00Z", sinActividad: true }),
        insc({ id: "4", alumnoId: "a4", nombre: "Terminó", ultimaActividad: "2026-12-01T00:00:00Z", sinActividad: true, avance: 100 }),
      ],
      SIN_EXTRA,
      AHORA,
    );
    expect(r.sinEntrar.personas.map((p) => p.nombre)).toEqual(["Ana"]);
    expect(r.seVan.personas.map((p) => p.nombre)).toEqual(["Luis"]);
    expect(r.nuevos).toBe(1);
  });

  it("junta los cursos de un mismo estudiante y no cuenta inscripciones no activas", () => {
    const r = armarResumen(
      [
        insc({ id: "1", alumnoId: "a1", nombre: "Ana", ultimaActividad: null, cursoTitulo: "A" }),
        insc({ id: "2", alumnoId: "a1", nombre: "Ana", ultimaActividad: null, cursoTitulo: "B" }),
        insc({ id: "3", alumnoId: "a2", ultimaActividad: null, estado: "cancelada" }),
        insc({ id: "4", alumnoId: "a3", estado: "pendiente" }),
      ],
      SIN_EXTRA,
      AHORA,
    );
    expect(r.sinEntrar.total).toBe(1);
    expect(r.sinEntrar.personas[0].detalle).toBe("inscrito en «A», «B»");
    expect(r.porActivar).toBe(1);
  });

  it("marca dificultad por dominio bajo, pero no por solo no entrar", () => {
    const r = armarResumen(
      [
        insc({ id: "1", alumnoId: "a1", nombre: "Ana", dominio: { dominadas: 3, total: 10, pct: 30 } }),
        insc({ id: "2", alumnoId: "a2", nombre: "Eva", sinActividad: true, ultimaActividad: null }),
      ],
      SIN_EXTRA,
      AHORA,
    );
    expect(r.lesCuesta.personas.map((p) => p.nombre)).toEqual(["Ana"]);
    expect(r.lesCuesta.personas[0].detalle).toContain("domina 30 %");
  });

  it("nombra hasta MAX_POR_GRUPO y cuenta el total", () => {
    const filas = Array.from({ length: MAX_POR_GRUPO + 3 }, (_, k) => insc({ id: `${k}`, alumnoId: `a${k}`, ultimaActividad: null }));
    const r = armarResumen(filas, SIN_EXTRA, AHORA);
    expect(r.sinEntrar.total).toBe(MAX_POR_GRUPO + 3);
    expect(r.sinEntrar.personas).toHaveLength(MAX_POR_GRUPO);
  });

  it("cuenta como activos de ayer a estudiantes únicos con actividad en 24 h", () => {
    const r = armarResumen([insc({ id: "1", alumnoId: "a1" }), insc({ id: "2", alumnoId: "a1", cursoId: "c2" }), insc({ id: "3", alumnoId: "a2", ultimaActividad: "2026-12-10T00:00:00Z" })], SIN_EXTRA, AHORA);
    expect(r.activosAyer).toBe(1);
  });
});

describe("hayQueAvisar y asunto", () => {
  it("no avisa si solo hay buenas noticias", () => {
    const r = armarResumen([insc({ creadaEn: "2026-12-15T10:00:00Z" })], SIN_EXTRA, AHORA);
    expect(r.nuevos).toBe(1);
    expect(hayQueAvisar(r)).toBe(false);
  });

  it("avisa por entregas por revisar y lo pone en el asunto", () => {
    const r = armarResumen([], { temas: [], porRevisar: 2 }, AHORA);
    expect(hayQueAvisar(r)).toBe(true);
    expect(asunto(r, "Mi Academia")).toBe("Mi Academia hoy: 2 entregas por revisar");
  });

  it("el asunto lleva lo más urgente primero y como máximo dos titulares", () => {
    const r = armarResumen(
      [insc({ id: "1", alumnoId: "a1", ultimaActividad: null }), insc({ id: "2", alumnoId: "a2", dominio: { dominadas: 1, total: 10, pct: 10 } })],
      { temas: [], porRevisar: 1 },
      AHORA,
    );
    expect(asunto(r, "X")).toBe("X hoy: 1 estudiante con dificultad · 1 no ha entrado");
  });
});

describe("correo del resumen", () => {
  it("escapa nombres y enlaza al estudiante en el panel", () => {
    const r = armarResumen([insc({ alumnoId: "a/1", nombre: "<b>Ana</b>", ultimaActividad: null })], SIN_EXTRA, AHORA);
    const c = armarCorreoResumen(r, { academia: "A & B", color: "#123456", panel: "https://panel.test" });
    expect(c.html).toContain("&lt;b&gt;Ana&lt;/b&gt;");
    expect(c.html).not.toContain("<b>Ana</b>");
    expect(c.html).toContain("https://panel.test/estudiantes?alumno=a%2F1");
    expect(c.text).toContain("No han entrado (1)");
    expect(c.asunto).toBe("A & B hoy: 1 no ha entrado");
  });

  it("usa un color por defecto si el de la academia no es válido", () => {
    const r = armarResumen([], { temas: [], porRevisar: 1 }, AHORA);
    expect(armarCorreoResumen(r, { academia: "A", color: "red;x", panel: "p" }).html).toContain("#2563eb");
  });
});

describe("utilidades", () => {
  it("fecha local en Chile (UTC-3 en diciembre)", () => {
    expect(fechaLocal(Date.parse("2026-12-15T02:00:00Z"))).toBe("2026-12-14");
    expect(fechaLocal(Date.parse("2026-12-15T04:00:00Z"))).toBe("2026-12-15");
  });
  it("lee la lista del piloto", () => {
    expect(academiasPiloto(" a, b ,,")).toEqual(["a", "b"]);
    expect(academiasPiloto(undefined)).toEqual([]);
  });
  it("suma la copia a los destinatarios sin repetir", () => {
    expect(destinatarios(["a@x.cl"], " b@y.cl, A@x.cl ")).toEqual(["a@x.cl", "b@y.cl"]);
    expect(destinatarios(["a@x.cl"], undefined)).toEqual(["a@x.cl"]);
  });
});
