"use server";

// Server Actions del Espacio del Creador: UNICA superficie que usan las
// paginas/clientes. Ninguna recibe tenant_id: el tenant sale de la sesion
// (ver tenantActual.ts). Todas devuelven Resultado serializable.
import { revalidatePath } from "next/cache";
import { medirExperto } from "../analitica/experto";
import type { EventosExperto, NombreEventoExperto } from "../analitica/eventos";
import * as academia from "./academia";
import * as pagina from "./pagina";
import type { CambiosContenido, ClaveTemplate, PaginaAcademia } from "./paginaReglas";
import * as cursos from "./cursos";
import * as estructura from "./estructura";
import * as estudiantes from "./estudiantes";
import * as inscripciones from "./inscripciones";
import * as publicacion from "./publicacion";
import type {
  CampoCurso,
  ModoCreacionCurso,
  PasoEditor,
  Resultado,
  ResultadoValidacionPublicacion,
  TenantCreador,
  TipoLeccion,
} from "./types";

async function seguro<T>(fn: () => Promise<Resultado<T>>, rutas: string[] = []): Promise<Resultado<T>> {
  try {
    const r = await fn();
    if (r.ok) for (const ruta of rutas) revalidatePath(ruta, "layout");
    return r;
  } catch (e) {
    if (e instanceof Error && e.name === "SinTenantError") return { ok: false, error: e.message };
    console.error("[creador] acción falló", e);
    return { ok: false, error: "Algo salió mal. Inténtalo de nuevo." };
  }
}

/** Si la acción salió bien, registra el evento del experto (ADR 049) y devuelve el mismo resultado. */
async function medido<T, E extends NombreEventoExperto>(
  r: Resultado<T>,
  evento: E,
  props: EventosExperto[E] | ((data: T) => EventosExperto[E]),
): Promise<Resultado<T>> {
  if (r.ok) await medirExperto(evento, typeof props === "function" ? (props as (d: T) => EventosExperto[E])(r.data) : props);
  return r;
}

const RUTAS_CURSOS = ["/", "/cursos"];

// ---- Academia -------------------------------------------------------------
export async function guardarMarcaAction(input: academia.MarcaInput): Promise<Resultado<TenantCreador>> {
  return seguro(() => academia.actualizarMarca(input), ["/"]);
}
export async function guardarAparienciaAction(input: academia.AparienciaInput): Promise<Resultado<TenantCreador>> {
  return seguro(() => academia.actualizarApariencia(input), ["/"]);
}
export async function completarOnboardingAction(input: academia.MarcaInput): Promise<Resultado<TenantCreador>> {
  return medido(await seguro(() => academia.completarOnboarding(input), ["/"]), "onboarding_completado", {});
}
/** FormData con el campo "logo" (File). */
export async function subirLogoAction(formData: FormData): Promise<Resultado<TenantCreador>> {
  const f = formData.get("logo");
  if (!(f instanceof File) || f.size === 0) return { ok: false, error: "Selecciona un archivo." };
  return seguro(() => academia.subirLogo(f), ["/"]);
}
export async function quitarLogoAction(): Promise<Resultado<TenantCreador>> {
  return seguro(() => academia.quitarLogo(), ["/"]);
}

// ---- Pagina publica de la academia (ADR 021) -----------------------------
const RUTAS_PAGINA = ["/mi-academia"];

export async function guardarPaginaAction(cambios: CambiosContenido): Promise<Resultado<PaginaAcademia>> {
  return seguro(() => pagina.guardarContenido(cambios));
}
export async function elegirTemplateAction(template: ClaveTemplate): Promise<Resultado<PaginaAcademia>> {
  return seguro(() => pagina.elegirTemplate(template), RUTAS_PAGINA);
}
export async function publicarPaginaAction(): Promise<Resultado<PaginaAcademia>> {
  // "/" revalida el sitio publico de la academia (mismo proyecto, ADR 002).
  return medido(await seguro(() => pagina.publicarPagina(), [...RUTAS_PAGINA, "/"]), "pagina_publicada", {});
}
export async function agregarTestimonioAction(input: { nombre: string; texto: string; autorizado: boolean }): Promise<Resultado<PaginaAcademia>> {
  return seguro(() => pagina.agregarTestimonio(input));
}
export async function quitarTestimonioAction(indice: number): Promise<Resultado<PaginaAcademia>> {
  return seguro(() => pagina.quitarTestimonio(indice));
}
/** FormData con el campo "foto" (File). */
export async function subirFotoPortadaAction(formData: FormData): Promise<Resultado<PaginaAcademia>> {
  const f = formData.get("foto");
  if (!(f instanceof File) || f.size === 0) return { ok: false, error: "Selecciona una foto." };
  return seguro(() => pagina.subirFotoPortada(f));
}
export async function quitarFotoPortadaAction(): Promise<Resultado<PaginaAcademia>> {
  return seguro(() => pagina.quitarFotoPortada());
}
export async function solicitarDominioAction(dominio: string): Promise<Resultado<PaginaAcademia>> {
  return medido(await seguro(() => pagina.solicitarDominio(dominio), RUTAS_PAGINA), "dominio_solicitado", {});
}
export async function cancelarSolicitudDominioAction(): Promise<Resultado<PaginaAcademia>> {
  return seguro(() => pagina.cancelarSolicitudDominio(), RUTAS_PAGINA);
}

// ---- Cursos ---------------------------------------------------------------
export async function crearCursoAction(input: { titulo?: string; modo: ModoCreacionCurso }): Promise<Resultado<{ id: string }>> {
  return medido(await seguro(() => cursos.crearCurso(input), RUTAS_CURSOS), "curso_creado", (d) => ({ curso_id: d.id, modo: input.modo }));
}
export async function guardarCampoCursoAction(cursoId: string, campo: CampoCurso, valor: unknown): Promise<Resultado> {
  return medido(await seguro(() => cursos.updateCursoCampo(cursoId, campo, valor)), "editor_campo_guardado", {
    curso_id: cursoId,
    campo,
    paso: cursos.pasoDeCampo(campo),
  });
}
export async function guardarPasoAction(cursoId: string, paso: PasoEditor, datos: Partial<Record<CampoCurso, unknown>>): Promise<Resultado> {
  return seguro(() => cursos.updatePaso(cursoId, paso, datos));
}
export async function eliminarCursoAction(cursoId: string): Promise<Resultado> {
  return seguro(() => cursos.eliminarCurso(cursoId), RUTAS_CURSOS);
}

// ---- Modulos y lecciones --------------------------------------------------
export async function crearModuloAction(cursoId: string, titulo: string) {
  return seguro(() => estructura.crearModulo(cursoId, titulo));
}
export async function renombrarModuloAction(moduloId: string, titulo: string) {
  return seguro(() => estructura.renombrarModulo(moduloId, titulo));
}
export async function moverModuloAction(moduloId: string, direccion: "subir" | "bajar") {
  return seguro(() => estructura.moverModulo(moduloId, direccion));
}
export async function eliminarModuloAction(moduloId: string) {
  return seguro(() => estructura.eliminarModulo(moduloId));
}
export async function crearLeccionAction(moduloId: string, input: { titulo: string; tipo: TipoLeccion }) {
  return medido(await seguro(() => estructura.crearLeccion(moduloId, input)), "leccion_creada", { modulo_id: moduloId, tipo: input.tipo });
}
export async function actualizarLeccionAction(leccionId: string, patch: estructura.LeccionPatch) {
  return seguro(() => estructura.actualizarLeccion(leccionId, patch));
}
export async function moverLeccionAction(leccionId: string, direccion: "subir" | "bajar") {
  return seguro(() => estructura.moverLeccion(leccionId, direccion));
}
export async function eliminarLeccionAction(leccionId: string) {
  return seguro(() => estructura.eliminarLeccion(leccionId));
}

// ---- Publicacion ----------------------------------------------------------
export async function validarPublicacionAction(cursoId: string): Promise<Resultado<ResultadoValidacionPublicacion>> {
  return medido(await seguro(() => publicacion.validarCursoParaPublicar(cursoId)), "publicacion_validada", (d) => ({
    curso_id: cursoId,
    puede_publicar: d.puedePublicar,
    bloqueos: d.bloqueos.length,
    pasos_con_bloqueos: [...new Set(d.bloqueos.map((b) => b.paso))],
  }));
}
export async function publicarCursoAction(cursoId: string): Promise<Resultado<{ url: string; slug: string }>> {
  return medido(await seguro(() => publicacion.publicarCurso(cursoId), RUTAS_CURSOS), "curso_publicado", { curso_id: cursoId });
}
export async function despublicarCursoAction(cursoId: string): Promise<Resultado> {
  return medido(await seguro(() => publicacion.despublicarCurso(cursoId), RUTAS_CURSOS), "curso_despublicado", { curso_id: cursoId });
}

// ---- Estudiantes ----------------------------------------------------------
export async function registrarEstudiantesAction(cursoId: string, texto: string): Promise<Resultado<estudiantes.ResumenRegistro>> {
  return medido(await seguro(() => estudiantes.registrarEstudiantes(cursoId, texto), ["/", "/estudiantes", "/cursos"]), "estudiantes_registrados", (d) => ({
    curso_id: cursoId,
    agregados: d.agregados.length,
    invalidos: d.invalidos.length,
  }));
}
export async function quitarEstudianteAction(invitacionId: string): Promise<Resultado> {
  return seguro(() => estudiantes.quitarEstudiante(invitacionId), ["/estudiantes"]);
}
export async function activarInscripcionAction(inscripcionId: string, medio: string, confirmaPago: boolean): Promise<Resultado> {
  return medido(await seguro(() => inscripciones.activarInscripcion(inscripcionId, medio, confirmaPago), ["/", "/estudiantes"]), "inscripcion_resuelta", { resultado: "activada" });
}
export async function rechazarInscripcionAction(inscripcionId: string): Promise<Resultado> {
  return medido(await seguro(() => inscripciones.rechazarInscripcion(inscripcionId), ["/", "/estudiantes"]), "inscripcion_resuelta", { resultado: "rechazada" });
}