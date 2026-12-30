// Resumen diario al creador (ADR 049): carga, arma y envía por correo y push.
// Lo llama SOLO el cron (/api/cron/resumen-diario, con CRON_SECRET). No hay sesión, así que usa
// el cliente admin; recorre solo las academias del piloto y cada query filtra por tenant_id
// (los cargadores del Inicio reciben el contexto y filtran igual que con sesión).
import { urlPanel } from "../auth/panel";
import { listarInscripciones } from "../creador/inscripciones";
import { cargarTemasDificiles } from "../creador/actividadReciente";
import { listarRevisiones } from "../creador/tareas";
import { COLUMNAS_TENANT, mapTenant, type ContextoDatos } from "../creador/tenantActual";
import type { TenantCreador } from "../creador/types";
import { enviarCorreo } from "../email/resend";
import { supabaseAdmin } from "../supabase/admin";
import { armarCorreoResumen } from "./correoResumen";
import { enviarPush } from "./push";
import { academiasPiloto, armarResumen, destinatarios, fechaLocal, hayQueAvisar, titulares } from "./resumenReglas";

export interface ResultadoAcademia {
  academia: string;
  estado: "enviado" | "nada_que_avisar" | "ya_enviado" | "simulado" | "error";
  asunto?: string;
  correos?: number;
  push?: number;
}

/** `simular`: arma el resumen y no envía ni registra nada (para probar en dev). */
export async function enviarResumenesDiarios(opciones: { simular?: boolean; ahora?: number } = {}): Promise<ResultadoAcademia[]> {
  const slugs = academiasPiloto(process.env.RESUMEN_DIARIO_ACADEMIAS);
  if (!slugs.length) return [];
  const { data, error } = await supabaseAdmin.from("tenants").select(COLUMNAS_TENANT).in("slug", slugs);
  if (error) throw new Error(`tenants: ${error.message}`);
  const resultados: ResultadoAcademia[] = [];
  // En serie: son pocas academias y así no se multiplican las conexiones.
  for (const fila of data ?? []) {
    const tenant = mapTenant(fila);
    try {
      resultados.push(await resumenDeAcademia(tenant, opciones.ahora ?? Date.now(), !!opciones.simular));
    } catch (e) {
      console.error("[resumen] academia", tenant.slug, e instanceof Error ? e.message : e);
      resultados.push({ academia: tenant.slug, estado: "error" });
    }
  }
  return resultados;
}

async function resumenDeAcademia(tenant: TenantCreador, ahora: number, simular: boolean): Promise<ResultadoAcademia> {
  const T = tenant.id;
  const ctx: ContextoDatos = { tenant, db: supabaseAdmin };
  const [insc, temas, revisiones] = await Promise.all([listarInscripciones({}, ctx), cargarTemasDificiles(ctx), listarRevisiones(ctx)]);
  const r = armarResumen(insc, { temas, porRevisar: revisiones.filter((f) => f.estado === "por_revisar").length }, ahora);
  if (!hayQueAvisar(r)) return { academia: tenant.slug, estado: "nada_que_avisar" };

  const correo = armarCorreoResumen(r, { academia: tenant.nombre, color: tenant.colorPrimario, panel: urlPanel() });
  if (simular) return { academia: tenant.slug, estado: "simulado", asunto: correo.asunto };

  // Reclama el día antes de enviar: si el cron corre dos veces, el segundo no repite.
  const fecha = fechaLocal(ahora);
  const { data: reclamo, error: errReclamo } = await supabaseAdmin
    .from("notificaciones_envios")
    .upsert({ tenant_id: T, tipo: "resumen_diario", fecha }, { onConflict: "tenant_id,tipo,fecha", ignoreDuplicates: true })
    .select("id");
  if (errReclamo) throw new Error(`notificaciones_envios: ${errReclamo.message}`);
  if (!reclamo?.length) return { academia: tenant.slug, estado: "ya_enviado" };

  // Destinatarios: el equipo de la academia (membresías), cada uno en su propio correo.
  const { data: miembros } = await supabaseAdmin.from("membresias").select("user_id").eq("tenant_id", T);
  const equipo = (
    await Promise.all((miembros ?? []).map(async (m) => (await supabaseAdmin.auth.admin.getUserById(m.user_id as string)).data.user?.email ?? null))
  ).filter((c): c is string => !!c);
  const correos = destinatarios(equipo, process.env.RESUMEN_DIARIO_COPIA);
  let enviadosCorreo = 0;
  for (const to of correos) {
    if (await enviarCorreo({ to: [to], subject: correo.asunto, html: correo.html, text: correo.text })) enviadosCorreo += 1;
  }

  const { data: subs } = await supabaseAdmin.from("push_suscripciones").select("endpoint, p256dh, auth").eq("tenant_id", T);
  const push = await enviarPush(
    (subs ?? []).map((s) => ({ endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string })),
    { titulo: `${tenant.nombre} hoy`, cuerpo: titulares(r).slice(0, 3).join(" · "), url: "/inicio" },
  );
  if (push.vencidos.length) await supabaseAdmin.from("push_suscripciones").delete().eq("tenant_id", T).in("endpoint", push.vencidos);

  await supabaseAdmin
    .from("notificaciones_envios")
    .update({ correos: enviadosCorreo, push: push.enviados })
    .eq("tenant_id", T)
    .eq("tipo", "resumen_diario")
    .eq("fecha", fecha);
  return { academia: tenant.slug, estado: "enviado", asunto: correo.asunto, correos: enviadosCorreo, push: push.enviados };
}
