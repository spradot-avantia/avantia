// Configuración de PostHog por variables de entorno (ADR 040). Sin NEXT_PUBLIC_POSTHOG_KEY la
// analítica queda apagada: ni el cliente ni el servidor envían nada.
export const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
export const POSTHOG_HOST = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(/\/$/, "");

export const analiticaActiva = (): boolean => POSTHOG_KEY.length > 0;

/**
 * Clave del proyecto «Avantia Expertos» en PostHog (ADR 049). Separada de la de alumnos para no
 * mezclar personas. Sin ella no se envía ningún evento de expertos. Solo servidor.
 */
export const POSTHOG_KEY_EXPERTOS = process.env.POSTHOG_KEY_EXPERTOS ?? "";

/**
 * Id numérico del proyecto «Avantia Expertos» en PostHog (solo servidor). Sirve para armar el
 * enlace «Ver en PostHog» de /admin/analitica; sin él, la columna muestra «—».
 */
export const POSTHOG_PROYECTO_EXPERTOS = process.env.POSTHOG_PROYECTO_EXPERTOS ?? "";

/** Host de la app de PostHog (no el de ingesta): us.i.posthog.com → us.posthog.com. */
export const POSTHOG_APP = POSTHOG_HOST.replace("://us.i.", "://us.").replace("://eu.i.", "://eu.");