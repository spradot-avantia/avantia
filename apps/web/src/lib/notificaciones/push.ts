// Envío de avisos push web al creador (ADR 049). Solo backend: firma con VAPID.
import { sendNotification, setVapidDetails } from "web-push";

export interface SuscripcionPush {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface AvisoPush {
  titulo: string;
  cuerpo: string;
  /** Ruta del panel que abre el aviso (p. ej. /inicio). */
  url: string;
}

let configurado: boolean | null = null;

/** false si faltan las claves VAPID: el resumen sigue por correo. */
export function pushDisponible(): boolean {
  if (configurado !== null) return configurado;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) {
    console.warn("[push] faltan NEXT_PUBLIC_VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY: no se envían avisos push");
    return (configurado = false);
  }
  setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contacto@goavantia.com", pub, priv);
  return (configurado = true);
}

/**
 * Envía a cada suscripción. Devuelve cuántos salieron y los endpoints vencidos (404/410),
 * que quien llama debe borrar.
 */
export async function enviarPush(subs: SuscripcionPush[], aviso: AvisoPush): Promise<{ enviados: number; vencidos: string[] }> {
  if (!subs.length || !pushDisponible()) return { enviados: 0, vencidos: [] };
  const payload = JSON.stringify({ title: aviso.titulo, body: aviso.cuerpo, url: aviso.url });
  let enviados = 0;
  const vencidos: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 12 * 3600 });
        enviados += 1;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) vencidos.push(s.endpoint);
        else console.error("[push] no se pudo enviar", status ?? (e instanceof Error ? e.message : e));
      }
    }),
  );
  return { enviados, vencidos };
}
