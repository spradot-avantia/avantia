import { describe, expect, it } from "vitest";
import { califica, etiquetaDe, normalizarOrigen, postulacionSchema, resumenPostulacion, DEDICACIONES } from "./validacion";

const ok = {
  nombre: " Ana ",
  email: " ANA@Correo.com ",
  dedicacion: "vende_online",
  ensenas: "Finanzas personales para independientes",
  alumnos: "tiene_alumnos",
  publicar: "30_dias",
  horas: "2_4",
  perfil: "",
};

describe("postulacionSchema", () => {
  it("normaliza nombre y correo, y deja el perfil vacío en null", () => {
    const r = postulacionSchema.parse(ok);
    expect(r.nombre).toBe("Ana");
    expect(r.email).toBe("ana@correo.com");
    expect(r.perfil).toBeNull();
  });
  it("rechaza correo inválido, nombre vacío y texto vacío o muy largo", () => {
    expect(postulacionSchema.safeParse({ ...ok, email: "ana@" }).success).toBe(false);
    expect(postulacionSchema.safeParse({ ...ok, nombre: "  " }).success).toBe(false);
    expect(postulacionSchema.safeParse({ ...ok, ensenas: "   " }).success).toBe(false);
    expect(postulacionSchema.safeParse({ ...ok, ensenas: "x".repeat(281) }).success).toBe(false);
  });
  it("exige responder cada pregunta de selección con una opción válida", () => {
    for (const campo of ["dedicacion", "alumnos", "publicar", "horas"] as const) {
      expect(postulacionSchema.safeParse({ ...ok, [campo]: "" }).success).toBe(false);
      expect(postulacionSchema.safeParse({ ...ok, [campo]: "inventado" }).success).toBe(false);
    }
  });
  it("acepta el perfil sin https:// y rechaza texto que no es un enlace", () => {
    expect(postulacionSchema.parse({ ...ok, perfil: "linkedin.com/in/ana" }).perfil).toBe("https://linkedin.com/in/ana");
    expect(postulacionSchema.parse({ ...ok, perfil: "https://ana.cl" }).perfil).toBe("https://ana.cl");
    expect(postulacionSchema.safeParse({ ...ok, perfil: "mi linkedin" }).success).toBe(false);
  });
});

describe("califica", () => {
  it("pide alumnos o contenido, publicar en 30 días o menos y 2 horas o más", () => {
    expect(califica({ alumnos: "tiene_alumnos", publicar: "2_semanas", horas: "5_mas" })).toBe(true);
    expect(califica({ alumnos: "tiene_contenido", publicar: "30_dias", horas: "2_4" })).toBe(true);
    expect(califica({ alumnos: "idea", publicar: "30_dias", horas: "2_4" })).toBe(false);
    expect(califica({ alumnos: "tiene_alumnos", publicar: "2_3_meses", horas: "2_4" })).toBe(false);
    expect(califica({ alumnos: "tiene_alumnos", publicar: "no_se", horas: "5_mas" })).toBe(false);
    expect(califica({ alumnos: "tiene_alumnos", publicar: "30_dias", horas: "menos_2" })).toBe(false);
  });
});

describe("normalizarOrigen", () => {
  it("toma el código del enlace y lo pasa a mayúsculas", () => {
    expect(normalizarOrigen("A-M2")).toBe("A-M2");
    expect(normalizarOrigen("b-m1")).toBe("B-M1");
  });
  it("queda en directo si no viene o trae caracteres raros", () => {
    expect(normalizarOrigen(undefined)).toBe("directo");
    expect(normalizarOrigen("")).toBe("directo");
    expect(normalizarOrigen("<script>")).toBe("directo");
    expect(normalizarOrigen("A-M2-MUY-LARGO")).toBe("directo");
  });
});

describe("resumen y etiquetas", () => {
  it("arma el resumen para el correo al equipo", () => {
    const r = resumenPostulacion(postulacionSchema.parse(ok), "A-M2");
    expect(r).toContain("Qué enseña y a quién: Finanzas personales para independientes");
    expect(r).toContain("Vende online");
    expect(r).toContain("Califica: sí");
    expect(r).toContain("Origen: A-M2");
    expect(r.length).toBeLessThanOrEqual(600);
  });
  it("devuelve null para valores antiguos o vacíos", () => {
    expect(etiquetaDe(DEDICACIONES, null)).toBeNull();
    expect(etiquetaDe(DEDICACIONES, "consultor_coach")).toBe("Consultor o coach");
  });
});

describe("normalizarOrigen aplicada dos veces (página y servidor)", () => {
  it.each([undefined, "directo", "DIRECTO", "<script>", "a-m2"])("no cambia el resultado con %s", (c) => {
    const una = normalizarOrigen(c);
    expect(normalizarOrigen(una)).toBe(una);
    expect(una).toBe(c === "a-m2" ? "A-M2" : "directo");
  });
});
