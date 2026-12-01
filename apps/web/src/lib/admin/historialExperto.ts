// Enlace «Ver en PostHog» de /admin/analitica: abre el historial del experto en el proyecto
// «Avantia Expertos». El id que viaja es el seudónimo (HMAC), nunca el correo ni el user_id.
// Solo servidor (usa el secreto de identidad).
import { POSTHOG_APP, POSTHOG_PROYECTO_EXPERTOS } from "../analitica/config";
import { idExperto } from "../analitica/identidad";

/** null si falta configurar PostHog o la academia no tiene dueño. */
export function urlHistorialExperto(usuarioId: string | undefined): string | null {
  if (!usuarioId || !POSTHOG_PROYECTO_EXPERTOS) return null;
  const id = idExperto(usuarioId);
  if (!id) return null;
  return `${POSTHOG_APP}/project/${POSTHOG_PROYECTO_EXPERTOS}/person/${encodeURIComponent(id)}`;
}