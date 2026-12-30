import { notFound } from "next/navigation";
import { EmptyState, LinkButton, SinAcademia } from "../../../../../../components/creador";
import { EditorModulo } from "../../../../../../components/creador/editor/EditorModulo";
import { cargarCursoParaEditor } from "../../../../../../lib/creador/editorData";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar módulo" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Pantalla de un módulo (ADR 029): el módulo debe pertenecer al curso del tenant de la sesión. */
export default async function EditarModuloPage(
  props: {
    params: Promise<{ cursoId: string; moduloId: string }>;
    searchParams: Promise<{ leccion?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  if (!UUID.test(params.moduloId)) notFound();
  const carga = await cargarCursoParaEditor(params.cursoId);

  if (carga.estado === "no_encontrado") notFound();
  if (carga.estado === "sin_academia") return <SinAcademia />;
  if (carga.estado === "error") {
    return (
      <EmptyState
        titulo="No pudimos abrir el módulo"
        descripcion="Hubo un problema al cargar tu curso. Tus cambios anteriores siguen guardados. Inténtalo de nuevo en unos minutos."
        accion={<LinkButton href="/cursos">Volver a Cursos</LinkButton>}
      />
    );
  }
  if (!carga.curso.modulos.some((m) => m.id === params.moduloId)) notFound();

  // ?leccion=<id> (desde el esquema del curso, ADR 032): abre esa lección; un id ajeno al módulo se ignora.
  const modulo = carga.curso.modulos.find((m) => m.id === params.moduloId);
  const pedida = searchParams.leccion;
  const leccionInicial = pedida && UUID.test(pedida) && modulo?.lecciones.some((l) => l.id === pedida) ? pedida : undefined;

  return <EditorModulo cursoInicial={carga.curso} moduloId={params.moduloId} urlPublica={carga.urlPublica} leccionInicial={leccionInicial} />;
}
