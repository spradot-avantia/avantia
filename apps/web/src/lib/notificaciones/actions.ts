"use server";

// Suscripciones push del creador (ADR 049). Cliente con sesión y RLS: el tenant y el usuario
// salen de la sesión, nunca del cliente; la política exige auth_tenant_id() y auth.uid().
import { z } from "zod";
import { getUsuarioActual } from "../auth/usuario";
import { getCreadorContext } from "../creador/tenantActual";
import type { Resultado } from "../creador/types";

const Suscripcion = z.object({
  endpoint: z.string().url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(10).max(100) }),
});

async function contexto() {
  const [ctx, usuario] = await Promise.all([getCreadorContext(), getUsuarioActual()]);
  // Sin sesión real (p. ej. demo local) no hay a quién asociar el dispositivo.
  if (!ctx || ctx.modo !== "sesion" || !usuario) return null;
  return { ...ctx, usuario };
}

export async function guardarSuscripcionPush(entrada: unknown): Promise<Resultado> {
  const datos = Suscripcion.safeParse(entrada);
  if (!datos.success) return { ok: false, error: "Este navegador entregó una suscripción inválida." };
  const c = await contexto();
  if (!c) return { ok: false, error: "Inicia sesión para activar los avisos." };
  const { endpoint, keys } = datos.data;
  // Si el navegador renovó la suscripción, se reemplaza la anterior del mismo endpoint.
  await c.db.from("push_suscripciones").delete().eq("tenant_id", c.tenant.id).eq("user_id", c.usuario.id).eq("endpoint", endpoint);
  const { error } = await c.db
    .from("push_suscripciones")
    .insert({ tenant_id: c.tenant.id, user_id: c.usuario.id, endpoint, p256dh: keys.p256dh, auth: keys.auth });
  if (error) {
    console.error("[push] no se guardó la suscripción", error.message);
    return { ok: false, error: "No pudimos activar los avisos. Inténtalo de nuevo." };
  }
  return { ok: true, data: undefined };
}

export async function quitarSuscripcionPush(endpoint: string): Promise<Resultado> {
  const c = await contexto();
  if (!c) return { ok: false, error: "Inicia sesión para cambiar los avisos." };
  const { error } = await c.db
    .from("push_suscripciones")
    .delete()
    .eq("tenant_id", c.tenant.id)
    .eq("user_id", c.usuario.id)
    .eq("endpoint", String(endpoint).slice(0, 1000));
  if (error) return { ok: false, error: "No pudimos desactivar los avisos. Inténtalo de nuevo." };
  return { ok: true, data: undefined };
}
