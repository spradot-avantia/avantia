// Reglas puras del resumen diario al creador (ADR 049). Sin base de datos ni red: la carga vive
// en resumenDiario.ts. Reutiliza las reglas del Inicio para que el correo y el panel digan lo mismo.
import { necesitanAyuda } from "../creador/actividadReglas";
import type { FilaInscripcion } from "../creador/inscripciones";

const DIA = 86400000;
/** Días de gracia tras inscribirse antes de avisar que no ha entrado. */
export const DIAS_GRACIA_SIN_ENTRAR = 2;
/** Estudiantes que se nombran por grupo; el resto va como «y N más». */
export const MAX_POR_GRUPO = 5;

export interface PersonaResumen {
  alumnoId: string;
  nombre: string;
  detalle: string;
}

export interface GrupoPersonas {
  total: number;
  personas: PersonaResumen[];
}

export interface TemaResumen {
  modulo: string;
  curso: string;
  cursoId: string;
  acierto: number;
  alumnos: number;
}

export interface Resumen {
  sinEntrar: GrupoPersonas;
  seVan: GrupoPersonas;
  lesCuesta: GrupoPersonas;
  temas: TemaResumen[];
  porRevisar: number;
  porActivar: number;
  /** Últimas 24 h. */
  nuevos: number;
  activosAyer: number;
}

function grupo(personas: PersonaResumen[]): GrupoPersonas {
  return { total: personas.length, personas: personas.slice(0, MAX_POR_GRUPO) };
}

/** Una persona por estudiante (aunque tenga varios cursos), con sus cursos en el detalle. */
function porAlumno(filas: FilaInscripcion[], detalle: (cursos: string[]) => string): PersonaResumen[] {
  const m = new Map<string, { nombre: string; cursos: string[] }>();
  for (const f of filas) {
    const g = m.get(f.alumnoId) ?? { nombre: f.nombre, cursos: [] };
    if (!g.cursos.includes(f.cursoTitulo)) g.cursos.push(f.cursoTitulo);
    m.set(f.alumnoId, g);
  }
  return Array.from(m, ([alumnoId, g]) => ({ alumnoId, nombre: g.nombre, detalle: detalle(g.cursos) }));
}

const enCursos = (cursos: string[]) => cursos.map((c) => `«${c}»`).join(", ");

export function armarResumen(
  insc: FilaInscripcion[],
  extra: { temas: TemaResumen[]; porRevisar: number },
  ahora: number,
): Resumen {
  const activas = insc.filter((i) => i.estado === "activa");
  const sinEntrar = activas.filter((i) => !i.ultimaActividad && new Date(i.creadaEn).getTime() <= ahora - DIAS_GRACIA_SIN_ENTRAR * DIA);
  // Se van: ya entraron, llevan 7+ días sin volver (regla de inscripciones.ts) y no han terminado.
  const seVan = activas.filter((i) => i.sinActividad && i.ultimaActividad && i.avance < 100);
  const ayuda = necesitanAyuda(insc).filter((a) => a.dominioBajo || a.rapidoSinDominio);
  return {
    sinEntrar: grupo(porAlumno(sinEntrar, (c) => `inscrito en ${enCursos(c)}`)),
    seVan: grupo(porAlumno(seVan, (c) => `sin volver a ${enCursos(c)} hace 7 días o más`)),
    lesCuesta: grupo(ayuda.map((a) => ({ alumnoId: a.alumnoId, nombre: a.alumno, detalle: a.motivo }))),
    temas: extra.temas,
    porRevisar: extra.porRevisar,
    porActivar: insc.filter((i) => i.estado === "pendiente").length,
    nuevos: insc.filter((i) => new Date(i.creadaEn).getTime() > ahora - DIA).length,
    activosAyer: new Set(activas.filter((i) => i.ultimaActividad && new Date(i.ultimaActividad).getTime() > ahora - DIA).map((i) => i.alumnoId)).size,
  };
}

/** Solo se envía si hay algo que pida acción; las buenas noticias solas no justifican un correo. */
export function hayQueAvisar(r: Resumen): boolean {
  return r.sinEntrar.total + r.seVan.total + r.lesCuesta.total + r.temas.length + r.porRevisar + r.porActivar > 0;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Frases cortas con lo que pide acción, en orden de urgencia (para el asunto y el push). */
export function titulares(r: Resumen): string[] {
  const t: string[] = [];
  if (r.lesCuesta.total) t.push(`${plural(r.lesCuesta.total, "estudiante", "estudiantes")} con dificultad`);
  if (r.sinEntrar.total) t.push(`${plural(r.sinEntrar.total, "no ha entrado", "no han entrado")}`);
  if (r.seVan.total) t.push(`${plural(r.seVan.total, "se está yendo", "se están yendo")}`);
  if (r.porRevisar) t.push(`${plural(r.porRevisar, "entrega", "entregas")} por revisar`);
  if (r.porActivar) t.push(`${plural(r.porActivar, "inscripción", "inscripciones")} por activar`);
  if (r.temas.length) t.push(`${plural(r.temas.length, "tema cuesta", "temas cuestan")} más`);
  return t;
}

export function asunto(r: Resumen, academia: string): string {
  const t = titulares(r);
  return t.length ? `${academia} hoy: ${t.slice(0, 2).join(" · ")}` : `${academia} hoy`;
}

/** Día local (YYYY-MM-DD) para no repetir el resumen el mismo día. */
export function fechaLocal(ahora: number, zona = "America/Santiago"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

/** Slugs del piloto desde `RESUMEN_DIARIO_ACADEMIAS` ("a, b"). Vacío = no se envía a nadie. */
export function academiasPiloto(valor: string | undefined): string[] {
  return (valor ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

/** Correos del equipo más la copia de `RESUMEN_DIARIO_COPIA` (solo se define en dev), sin repetir. */
export function destinatarios(equipo: string[], copia: string | undefined): string[] {
  return [...new Set([...equipo, ...academiasPiloto(copia)].map((c) => c.toLowerCase()))];
}
