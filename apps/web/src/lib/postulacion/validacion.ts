import { z } from "zod";

/** Solo para mostrar postulaciones antiguas (formulario con Google, ADR 011). */
export const RANGOS_ALUMNOS = [
  { value: "lt30", label: "Menos de 30" },
  { value: "30-100", label: "30 a 100" },
  { value: "100-300", label: "100 a 300" },
  { value: "gt300", label: "Más de 300" },
] as const;

// Opciones del formulario con filtro (documento «Mejoras Landing y formulario», 2026-12-21).
// El `value` se guarda en la base (migración 0028); el `label` es el texto que ve el postulante.
export const DEDICACIONES = [
  { value: "vende_online", label: "Ya vendo cursos o mentorías online", corto: "Vende online" },
  { value: "clases_presenciales", label: "Hago clases presenciales o 1:1", corto: "Clases presenciales o 1:1" },
  { value: "consultor_coach", label: "Soy consultor o coach y aún no enseño online", corto: "Consultor o coach" },
  { value: "otro", label: "Otro", corto: "Otro" },
] as const;

export const SITUACIONES_ALUMNOS = [
  { value: "tiene_alumnos", label: "Sí, ya tengo alumnos", corto: "Tiene alumnos" },
  { value: "tiene_contenido", label: "Tengo el contenido, pero aún no alumnos", corto: "Tiene contenido, sin alumnos" },
  { value: "idea", label: "Todavía es una idea", corto: "Es una idea" },
] as const;

export const PLAZOS_PUBLICAR = [
  { value: "2_semanas", label: "En 2 semanas", corto: "Publica en 2 semanas" },
  { value: "30_dias", label: "En 30 días", corto: "Publica en 30 días" },
  { value: "2_3_meses", label: "En 2 a 3 meses", corto: "Publica en 2 a 3 meses" },
  { value: "no_se", label: "No lo sé", corto: "No sabe cuándo publica" },
] as const;

export const HORAS_SEMANA = [
  { value: "menos_2", label: "Menos de 2", corto: "Menos de 2 h/semana" },
  { value: "2_4", label: "De 2 a 4", corto: "2 a 4 h/semana" },
  { value: "5_mas", label: "5 o más", corto: "5 o más h/semana" },
] as const;

type Opciones = readonly { value: string; label: string; corto: string }[];
const valoresDe = <T extends Opciones>(o: T) => o.map((x) => x.value) as unknown as readonly [T[number]["value"], ...T[number]["value"][]];

/** Texto corto de una opción guardada (para /admin y el correo de aviso); null si no hay. */
export function etiquetaDe(opciones: Opciones, valor: string | null | undefined): string | null {
  return opciones.find((o) => o.value === valor)?.corto ?? null;
}

/** LinkedIn o sitio web opcional: se acepta sin "https://" y se guarda con él. */
const perfil = z
  .string()
  .trim()
  .max(300, "El enlace es demasiado largo. Usa un máximo de 300 caracteres.")
  .transform((v) => (v === "" ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`))
  .refine((v) => v === null || /^https?:\/\/[^\s/.]+\.[^\s]+$/i.test(v), "Revisa el enlace: debería verse como linkedin.com/in/tu-nombre o tusitio.com.");

/** Postulación sin cuenta (ADR 014) con las preguntas del filtro del programa fundador. */
export const postulacionSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe tu nombre.")
    .max(80, "El nombre es demasiado largo. Usa un máximo de 80 caracteres."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Escribe tu correo.")
    .max(254, "El correo es demasiado largo.")
    .email("Revisa tu correo: parece que le falta algo."),
  dedicacion: z.enum(valoresDe(DEDICACIONES), { message: "Elige a qué te dedicas hoy." }),
  ensenas: z
    .string()
    .trim()
    .min(1, "Cuéntanos qué enseñas y a quién.")
    .max(280, "El texto es demasiado largo. Usa un máximo de 280 caracteres."),
  alumnos: z.enum(valoresDe(SITUACIONES_ALUMNOS), { message: "Elige una opción." }),
  publicar: z.enum(valoresDe(PLAZOS_PUBLICAR), { message: "Elige cuándo podrías publicar." }),
  horas: z.enum(valoresDe(HORAS_SEMANA), { message: "Elige cuántas horas podrías dedicarle." }),
  perfil,
});

export type DatosPostulacion = z.infer<typeof postulacionSchema>;

/**
 * Origen del experimento: el código del enlace (?c=A-M2). Solo letras, números y guion, hasta 12
 * caracteres; cualquier otra cosa (o nada) queda como "directo".
 */
export function normalizarOrigen(c: unknown): string {
  if (typeof c !== "string" || !/^[A-Za-z0-9-]{1,12}$/.test(c)) return "directo";
  // La página y el servidor normalizan el mismo valor: "directo" no debe pasar a "DIRECTO".
  return c.toLowerCase() === "directo" ? "directo" : c.toUpperCase();
}

/** Califica si tiene alumnos o contenido, puede publicar en 30 días o menos y dedicarle 2 horas o más. */
export function califica(d: Pick<DatosPostulacion, "alumnos" | "publicar" | "horas">): boolean {
  return (
    (d.alumnos === "tiene_alumnos" || d.alumnos === "tiene_contenido") &&
    (d.publicar === "2_semanas" || d.publicar === "30_dias") &&
    (d.horas === "2_4" || d.horas === "5_mas")
  );
}

/** Resumen en texto para el correo al equipo y para guardar si la migración 0028 aún no está aplicada. */
export function resumenPostulacion(d: DatosPostulacion, origen: string): string {
  return [
    `Qué enseña y a quién: ${d.ensenas}`,
    etiquetaDe(DEDICACIONES, d.dedicacion),
    etiquetaDe(SITUACIONES_ALUMNOS, d.alumnos),
    etiquetaDe(PLAZOS_PUBLICAR, d.publicar),
    etiquetaDe(HORAS_SEMANA, d.horas),
    `Califica: ${califica(d) ? "sí" : "no"}`,
    `Origen: ${origen}`,
  ].join(" · ");
}

export interface ValoresPostulacion {
  nombre: string;
  email: string;
  dedicacion: string;
  ensenas: string;
  alumnos: string;
  publicar: string;
  horas: string;
  perfil: string;
}

export interface EstadoPostulacion {
  ok?: boolean;
  mensaje?: string;
  errores?: Record<string, string>;
  valores?: ValoresPostulacion;
}

export const ESTADO_POSTULACION_INICIAL: EstadoPostulacion = {};
