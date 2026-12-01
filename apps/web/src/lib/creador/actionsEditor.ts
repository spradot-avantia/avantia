"use server";

// Server Actions propias del editor de curso (complementan actions.ts, que no
// se toca). Ninguna recibe tenant_id: sale de la sesion (tenantActual.ts).
import * as archivos from "./archivos";
import { medirExperto } from "../analitica/experto";
import { getCurso } from "./cursos";
import { actualizarModulo, crearLeccion, crearModulo, type ModuloPatch } from "./estructura";
import * as materiales from "./materiales";
import type { PreguntaQuiz } from "./quiz";
import { PLANTILLA_MODULO } from "./plantillaModulo";
import { guardarQuiz } from "./quizzes";
import type { CursoCompleto, Leccion, Material, Resultado, TipoMaterial } from "./types";

const SUGERIDA = ["Contexto", "Casos reales", "Aplicación"];

async function seguro<T>(fn: () => Promise<Resultado<T>>): Promise<Resultado<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Error && e.name === "SinTenantError") return { ok: false, error: e.message };
    console.error("[creador/editor] acción falló", e);
    return { ok: false, error: "Algo salió mal. Inténtalo de nuevo." };
  }
}

/** Relee el curso desde la base (para resincronizar tras un error de guardado). */
export async function obtenerCursoAction(cursoId: string): Promise<Resultado<CursoCompleto>> {
  return seguro(async () => {
    const c = await getCurso(cursoId);
    return c ? { ok: true, data: c } : { ok: false, error: "Curso no encontrado." };
  });
}

/** Agrega los 3 modulos de la estructura sugerida a un curso sin modulos. */
export async function aplicarEstructuraSugeridaAction(cursoId: string): Promise<Resultado<CursoCompleto>> {
  const r = await seguro(async () => {
    const actual = await getCurso(cursoId);
    if (!actual) return { ok: false, error: "Curso no encontrado." };
    if (actual.modulos.length === 0) {
      for (const t of SUGERIDA) {
        const r = await crearModulo(cursoId, t);
        if (!r.ok) return r;
      }
    }
    const c = await getCurso(cursoId);
    return c ? { ok: true, data: c } : { ok: false, error: "Curso no encontrado." };
  });
  if (r.ok) await medirExperto("ia_estructura_aplicada", { curso_id: cursoId });
  return r;
}

/**
 * Plantilla de módulo (ADR 032, F3): agrega las lecciones sugeridas SOLO si el módulo no tiene
 * ninguna (nunca pisa ni duplica lo que el creador ya armó). Devuelve el curso actualizado.
 */
export async function aplicarPlantillaModuloAction(cursoId: string, moduloId: string): Promise<Resultado<CursoCompleto>> {
  return seguro(async () => {
    const actual = await getCurso(cursoId);
    const modulo = actual?.modulos.find((m) => m.id === moduloId);
    if (!actual || !modulo) return { ok: false, error: "Módulo no encontrado." };
    if (modulo.lecciones.length === 0) {
      for (const l of PLANTILLA_MODULO) {
        const r = await crearLeccion(moduloId, l);
        if (!r.ok) return r;
      }
    }
    const c = await getCurso(cursoId);
    return c ? { ok: true, data: c } : { ok: false, error: "Curso no encontrado." };
  });
}

/** Guarda el quiz de repaso de un módulo (ADR 022). Reemplaza sus preguntas. */
export async function guardarQuizAction(moduloId: string, preguntas: PreguntaQuiz[]): Promise<Resultado<PreguntaQuiz[]>> {
  return seguro(() => guardarQuiz(moduloId, preguntas));
}

/** Actualiza título y presentación del módulo (descripción, «Qué aprenderás», duración). ADR 029. */
export async function actualizarModuloAction(moduloId: string, patch: ModuloPatch): Promise<Resultado> {
  return seguro(() => actualizarModulo(moduloId, patch));
}

// ---- Materiales (ADR 029, F2) ----------------------------------------------
export async function crearMaterialAction(
  moduloId: string,
  opciones: { leccionId?: string | null; tipo?: TipoMaterial } = {},
): Promise<Resultado<Material>> {
  return seguro(() => materiales.crearMaterial(moduloId, opciones));
}
export async function actualizarMaterialAction(materialId: string, patch: materiales.MaterialPatch): Promise<Resultado> {
  return seguro(() => materiales.actualizarMaterial(materialId, patch));
}
export async function moverMaterialAction(materialId: string, direccion: "subir" | "bajar"): Promise<Resultado> {
  return seguro(() => materiales.moverMaterial(materialId, direccion));
}
export async function eliminarMaterialAction(materialId: string): Promise<Resultado> {
  return seguro(() => materiales.eliminarMaterial(materialId));
}

// ---- Archivos propios como material (ADR 030) -------------------------------
export async function usoAlmacenamientoAction(): Promise<Resultado<archivos.Uso>> {
  return seguro(() => archivos.usoAlmacenamiento());
}
export async function prepararSubidaAction(
  materialId: string,
  archivo: { nombre: string; bytes: number },
): Promise<Resultado<{ ruta: string; token: string; mime: string }>> {
  return seguro(() => archivos.prepararSubida(materialId, archivo));
}
export async function confirmarSubidaAction(
  materialId: string,
  ruta: string,
  nombreOriginal: string,
): Promise<Resultado<{ material: Material; uso: archivos.Uso }>> {
  return seguro(() => archivos.confirmarSubida(materialId, ruta, nombreOriginal));
}
export async function quitarArchivoAction(materialId: string): Promise<Resultado<{ material: Material; uso: archivos.Uso }>> {
  return seguro(() => archivos.quitarArchivo(materialId));
}
export async function urlDeDescargaAction(materialId: string): Promise<Resultado<{ url: string }>> {
  return seguro(() => archivos.urlDeDescarga(materialId));
}

// ---- Archivo propio en una lección de tipo documento (ADR 030) -----------------------------
export async function prepararSubidaLeccionAction(
  leccionId: string,
  archivo: { nombre: string; bytes: number },
): Promise<Resultado<{ ruta: string; token: string; mime: string }>> {
  return seguro(() => archivos.prepararSubidaLeccion(leccionId, archivo));
}
export async function confirmarSubidaLeccionAction(
  leccionId: string,
  ruta: string,
  nombreOriginal: string,
): Promise<Resultado<{ leccion: Leccion; uso: archivos.Uso }>> {
  return seguro(() => archivos.confirmarSubidaLeccion(leccionId, ruta, nombreOriginal));
}
export async function quitarArchivoLeccionAction(leccionId: string): Promise<Resultado<{ leccion: Leccion; uso: archivos.Uso }>> {
  return seguro(() => archivos.quitarArchivoLeccion(leccionId));
}
export async function urlDeDescargaLeccionAction(leccionId: string): Promise<Resultado<{ url: string }>> {
  return seguro(() => archivos.urlDeDescargaLeccion(leccionId));
}
