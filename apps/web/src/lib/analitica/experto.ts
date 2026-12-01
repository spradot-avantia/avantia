// Envío de eventos de los Avantians (expertos) a PostHog desde el servidor (ADR 049). Best effort:
// un fallo o la falta de configuración nunca rompen la acción del experto. Solo servidor.
// El experto sale de la sesión (nunca de un parámetro); el modo demo no envía nada.
import { PostHog } from "posthog-node";
import { getUsuarioActual } from "../auth/usuario";
import { getCreadorContext } from "../creador/tenantActual";
import { correoEsStaff } from "../staff";
import { POSTHOG_HOST, POSTHOG_KEY_EXPERTOS } from "./config";
import type { EventosExperto, NombreEventoExperto } from "./eventos";
import { idExperto } from "./identidad";

let cliente: PostHog | null = null;

function obtener(): PostHog | null {
  if (!POSTHOG_KEY_EXPERTOS) return null;
  // flushAt 1 y sin intervalo: en serverless el proceso puede congelarse tras responder.
  cliente ??= new PostHog(POSTHOG_KEY_EXPERTOS, { host: POSTHOG_HOST, flushAt: 1, flushInterval: 0 });
  return cliente;
}

export async function medirExperto<E extends NombreEventoExperto>(evento: E, props: EventosExperto[E]): Promise<void> {
  try {
    const ph = obtener();
    if (!ph) return;
    const [usuario, ctx] = await Promise.all([getUsuarioActual(), getCreadorContext()]);
    if (!usuario || !ctx || ctx.modo !== "sesion") return;
    const distinctId = idExperto(usuario.id);
    if (!distinctId) return;
    // El staff también tiene academias de prueba: se marca para excluirlo en los paneles.
    const esStaff = await correoEsStaff(usuario.email);
    await ph.captureImmediate({
      distinctId,
      event: evento,
      properties: { ...props, tenant_id: ctx.tenant.id, origen: "servidor", $set: { es_staff: esStaff } },
      groups: { tenant: ctx.tenant.id },
    });
  } catch (err) {
    console.error("[analitica/experto] no se pudo enviar", evento, err instanceof Error ? err.message : err);
  }
}