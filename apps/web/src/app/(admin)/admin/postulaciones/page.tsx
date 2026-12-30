import Link from "next/link";
import { BotonConfirmar } from "../../../../components/admin/BotonConfirmar";
import { Badge } from "../../../../components/creador";
import { supabaseAdmin } from "../../../../lib/supabase/admin";
import { cambiarEstadoPostulacionAction } from "../../../../lib/postulacion/actions";
import { avisoPostulacion } from "../../../../lib/postulacion/avisos";
import { DEDICACIONES, HORAS_SEMANA, PLAZOS_PUBLICAR, RANGOS_ALUMNOS, SITUACIONES_ALUMNOS, etiquetaDe } from "../../../../lib/postulacion/validacion";

export const dynamic = "force-dynamic";

const ESTADOS = [
  { value: "nueva", label: "Nuevas", tono: "info" },
  { value: "contactada", label: "Contactadas", tono: "info" },
  { value: "aceptada", label: "Aceptadas", tono: "ok" },
  { value: "lista_espera", label: "Lista de espera", tono: "warning" },
  { value: "descartada", label: "Rechazadas", tono: "neutral" },
] as const;

type Estado = (typeof ESTADOS)[number]["value"];

// Acciones por estado actual. "Rechazar" guarda 'descartada'; rechazar a alguien
// ya aceptado le quita el acceso (se revisa en cada ingreso, ADR 015).
function accionesPara(estado: Estado) {
  const todas = [
    { estado: "aceptada", label: estado === "aceptada" ? "Reenviar invitación" : "Aceptar e invitar", primaria: true },
    { estado: "contactada", label: "Marcar contactada" },
    { estado: "lista_espera", label: "Lista de espera" },
    { estado: "descartada", label: estado === "aceptada" ? "Revocar acceso" : "Rechazar", peligro: true },
  ] as const;
  return todas.filter((a) => a.estado === "aceptada" || a.estado !== estado);
}

interface FilaPostulacion {
  id: string;
  created_at: string;
  nombre: string;
  email: string;
  descripcion: string | null;
  url: string | null;
  alumnos: string | null;
  estado: string;
  invitado_en: string | null;
  dedicacion?: string | null;
  tiene_alumnos?: string | null;
  publicar_en?: string | null;
  horas_semana?: string | null;
  origen?: string | null;
  califica?: boolean | null;
}

// Postulaciones al programa fundador (ADR 011/014). Tabla de plataforma sin
// tenant: el layout de /admin ya restringe a staff, por eso se lee con service role.
// El enlace del postulante se muestra como texto porque viene sin validar.
export default async function AdminPostulacionesPage(props: { searchParams: Promise<{ estado?: string; aviso?: string }> }) {
  const searchParams = await props.searchParams;
  const filtro = ESTADOS.find((e) => e.value === searchParams.estado)?.value;
  const aviso = avisoPostulacion(searchParams.aviso);

  // Columnas del formulario con filtro (migración 0028). Si la migración aún no está aplicada en esta
  // base, se lee sin ellas para que la lista siga funcionando.
  const BASE = "id, created_at, nombre, email, descripcion, url, alumnos, estado, invitado_en";
  const consulta = (columnas: string) => {
    let q = supabaseAdmin.from("postulaciones").select(columnas).order("created_at", { ascending: false }).limit(500);
    if (filtro) q = q.eq("estado", filtro);
    return q;
  };
  const [primera, { data: todas }] = await Promise.all([
    consulta(`${BASE}, dedicacion, tiene_alumnos, publicar_en, horas_semana, origen, califica`),
    supabaseAdmin.from("postulaciones").select("estado").limit(5000),
  ]);
  const { data, error } = (primera.error?.code === "42703" ? await consulta(BASE) : primera) as unknown as {
    data: FilaPostulacion[] | null;
    error: { message: string } | null;
  };

  const cuentas = new Map<string, number>();
  for (const p of todas ?? []) cuentas.set(p.estado, (cuentas.get(p.estado) ?? 0) + 1);

  const rango = (v: string | null) => RANGOS_ALUMNOS.find((r) => r.value === v)?.label ?? "—";
  const fecha = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Santiago" });

  return (
    <>
      <h1 className="ad-h1">Postulaciones</h1>
      <p className="ad-lede">
        Al aceptar, el postulante recibe un correo para crear su cuenta. Solo las personas aceptadas pueden registrarse e ingresar.
      </p>

      {aviso && (
        <p className="ad-msg" role={aviso.tono === "alerta" ? "alert" : "status"}>
          {aviso.texto}
        </p>
      )}

      <nav className="ad-filters" aria-label="Filtrar por estado">
        <Link href="/admin/postulaciones" className="ad-chip" aria-current={!filtro}>
          Todas ({todas?.length ?? 0})
        </Link>
        {ESTADOS.map((e) => (
          <Link key={e.value} href={`/admin/postulaciones?estado=${e.value}`} className="ad-chip" aria-current={filtro === e.value}>
            {e.label} ({cuentas.get(e.value) ?? 0})
          </Link>
        ))}
      </nav>

      {error ? (
        <p className="ad-msg">No se pudo consultar Supabase: {error.message}</p>
      ) : !data || data.length === 0 ? (
        <p className="ad-empty">No hay postulaciones{filtro ? " en este estado" : " todavía"}.</p>
      ) : (
        <div className="ad-list">
          {data.map((p) => {
            const est = ESTADOS.find((e) => e.value === p.estado);
            return (
              <article key={p.id} className="ad-row">
                <div className="ad-row__head">
                  <div>
                    <div className="ad-row__title">{p.nombre}</div>
                    <a className="ad-row__sub" href={`mailto:${p.email}`}>{p.email}</a>
                  </div>
                  <Badge tono={est?.tono ?? "neutral"}>{est?.label.replace(/s$/, "") ?? p.estado}</Badge>
                </div>
                {(p.califica !== undefined && p.califica !== null) || (p.origen && p.origen !== "directo") ? (
                  <div className="ad-meta">
                    {p.califica !== undefined && p.califica !== null && <Badge tono={p.califica ? "ok" : "neutral"}>{p.califica ? "Califica" : "No califica"}</Badge>}
                    {p.origen && p.origen !== "directo" && <Badge tono="neutral">Origen {p.origen}</Badge>}
                  </div>
                ) : null}
                {p.descripcion && <p className="ad-row__body">{p.descripcion}</p>}
                <div className="ad-meta">
                  <span>Postuló {fecha.format(new Date(p.created_at))}</span>
                  {p.invitado_en && <span>Invitado {fecha.format(new Date(p.invitado_en))}</span>}
                  {etiquetaDe(DEDICACIONES, p.dedicacion) && <span>{etiquetaDe(DEDICACIONES, p.dedicacion)}</span>}
                  {etiquetaDe(SITUACIONES_ALUMNOS, p.tiene_alumnos) && <span>{etiquetaDe(SITUACIONES_ALUMNOS, p.tiene_alumnos)}</span>}
                  {etiquetaDe(PLAZOS_PUBLICAR, p.publicar_en) && <span>{etiquetaDe(PLAZOS_PUBLICAR, p.publicar_en)}</span>}
                  {etiquetaDe(HORAS_SEMANA, p.horas_semana) && <span>{etiquetaDe(HORAS_SEMANA, p.horas_semana)}</span>}
                  {p.url && <span>{p.url}</span>}
                  {p.alumnos && <span>{rango(p.alumnos)} alumnos al año</span>}
                </div>
                <div className="ad-actions">
                  {accionesPara(p.estado as Estado).map((a) => (
                    <form key={a.estado} action={cambiarEstadoPostulacionAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="estado" value={a.estado} />
                      <input type="hidden" name="filtro" value={filtro ?? ""} />
                      {"peligro" in a ? (
                        <BotonConfirmar
                          className="av-btn cr-btn cr-btn--danger"
                          mensaje={
                            p.estado === "aceptada"
                              ? `¿Revocar el acceso de ${p.nombre}? Dejará de poder ingresar.`
                              : `¿Rechazar la postulación de ${p.nombre}?`
                          }
                        >
                          {a.label}
                        </BotonConfirmar>
                      ) : (
                        <button
                          type="submit"
                          className={`av-btn cr-btn ${"primaria" in a ? "av-btn--primary" : "av-btn--secondary"}`}
                        >
                          {a.label}
                        </button>
                      )}
                    </form>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
