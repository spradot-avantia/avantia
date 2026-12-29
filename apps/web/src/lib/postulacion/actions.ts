"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearLimitador } from "../auth/limite";
import { urlPanel } from "../auth/panel";
import { MSG_GENERICO, MSG_LIMITE, erroresPorCampo } from "../auth/validacion";
import { enviarCorreo, escaparHtml } from "../email/resend";
import { esDespliegueDePreview } from "../seo";
import { esStaff } from "../staff";
import { supabaseAdmin } from "../supabase/admin";
import {
  califica,
  normalizarOrigen,
  postulacionSchema,
  resumenPostulacion,
  type EstadoPostulacion,
  type ValoresPostulacion,
} from "./validacion";

/**
 * Postulación al programa fundador SIN iniciar sesión (ADR 014). El servidor
 * escribe con service role porque el postulante no tiene identidad; por eso
 * hay campo trampa, límite por IP/correo y validación estricta. No existe
 * tenant_id: es una tabla de plataforma (excepción documentada en ADR 011).
 */
const limitePorIp = crearLimitador(5, 10 * 60_000);
const limitePorCorreo = crearLimitador(3, 60 * 60_000);

function destinatariosAviso(): string[] {
  // En los despliegues de Preview (dev) NO hay direcciones reales por defecto: sin la variable no se
  // avisa a nadie, para que probar el formulario no escriba al equipo de verdad.
  const porDefecto = esDespliegueDePreview() ? "" : "javiera@goavantia.com,contacto@goavantia.com";
  return (process.env.POSTULACIONES_NOTIFY_TO ?? porDefecto)
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
}

/** La migración 0028 aún no está aplicada en esta base (columna inexistente). */
function faltaMigracion(error: { code?: string } | null): boolean {
  return error?.code === "42703" || error?.code === "PGRST204";
}

export async function enviarPostulacionAction(_prev: EstadoPostulacion, fd: FormData): Promise<EstadoPostulacion> {
  const texto = (k: string) => fd.get(k)?.toString() ?? "";
  const valores: ValoresPostulacion = {
    nombre: texto("nombre"),
    email: texto("email"),
    dedicacion: texto("dedicacion"),
    ensenas: texto("ensenas"),
    alumnos: texto("alumnos"),
    publicar: texto("publicar"),
    horas: texto("horas"),
    perfil: texto("perfil"),
  };
  // Campo trampa: las personas no lo ven; los bots lo llenan. Se responde "ok" sin guardar.
  if (texto("sitio") !== "") return { ok: true };

  const parsed = postulacionSchema.safeParse(valores);
  if (!parsed.success) return { errores: erroresPorCampo(parsed.error), valores };
  const d = parsed.data;
  const { nombre, email } = d;
  // El origen y "califica" los decide el servidor: nunca se confía en lo que mande el navegador.
  const origen = normalizarOrigen(texto("origen"));
  const fila = {
    nombre,
    descripcion: d.ensenas,
    url: d.perfil,
    dedicacion: d.dedicacion,
    tiene_alumnos: d.alumnos,
    publicar_en: d.publicar,
    horas_semana: d.horas,
    origen,
    califica: califica(d),
  };
  // Sin la migración 0028 se guarda igual, con las respuestas resumidas en la descripción.
  const filaAntigua = { nombre, descripcion: resumenPostulacion(d, origen).slice(0, 600), url: d.perfil };

  if (!limitePorIp.permitir(await ipCliente()) || !limitePorCorreo.permitir(email)) return { mensaje: MSG_LIMITE, valores };

  const { data: existente, error: errLectura } = await supabaseAdmin
    .from("postulaciones")
    .select("id, estado")
    .eq("email", email)
    .maybeSingle();
  if (errLectura) {
    console.error("[postulacion] lectura", errLectura.code ?? errLectura.message);
    return { mensaje: MSG_GENERICO, valores };
  }

  // Misma respuesta si ya existía: no se revela si un correo ya postuló.
  if (existente) {
    if (existente.estado === "nueva") {
      const { error } = await supabaseAdmin.from("postulaciones").update(fila).eq("id", existente.id);
      if (faltaMigracion(error)) await supabaseAdmin.from("postulaciones").update(filaAntigua).eq("id", existente.id);
    }
    return { ok: true };
  }

  let { error } = await supabaseAdmin.from("postulaciones").insert({ email, ...fila });
  if (faltaMigracion(error)) {
    console.warn("[postulacion] falta la migración 0028: se guarda sin columnas nuevas");
    ({ error } = await supabaseAdmin.from("postulaciones").insert({ email, ...filaAntigua }));
  }
  if (error) {
    console.error("[postulacion] guardar", error.code ?? error.message);
    return { mensaje: MSG_GENERICO, valores };
  }

  const para = destinatariosAviso();
  if (para.length === 0) return { ok: true };
  const resumen = resumenPostulacion(d, origen);
  const perfilTxt = d.perfil ? `\nPerfil: ${d.perfil}` : "";
  await enviarCorreo({
    to: para,
    replyTo: email,
    subject: `Nueva postulación${fila.califica ? "" : " (no califica)"}: ${nombre}`,
    text: `${nombre} <${email}>\n\n${resumen.replace(/ · /g, "\n")}${perfilTxt}\n\nRevisar: ${urlPanel()}/admin/postulaciones`,
    html: `<p><b>${escaparHtml(nombre)}</b> &lt;${escaparHtml(email)}&gt;</p><p>${resumen
      .split(" · ")
      .map(escaparHtml)
      .join("<br>")}</p>${d.perfil ? `<p>Perfil (sin verificar): ${escaparHtml(d.perfil)}</p>` : ""}<p><a href="${urlPanel()}/admin/postulaciones">Ver en el panel</a></p>`,
  });
  return { ok: true };
}

const ESTADOS = new Set(["nueva", "contactada", "aceptada", "lista_espera", "descartada"]);

/** Vuelve a la lista con un aviso visible (y conserva el filtro de estado que la persona tenía). */
function volverAPostulaciones(aviso: string, filtro: string): never {
  revalidatePath("/admin/postulaciones");
  const q = new URLSearchParams({ aviso });
  if (ESTADOS.has(filtro)) q.set("estado", filtro);
  redirect(`/admin/postulaciones?${q.toString()}`);
}

/**
 * Solo el equipo: cambia el estado y, al aceptar (o reenviar), manda la invitación a registrarse.
 * `invitado_en` solo se marca si el correo realmente salió: así la lista no dice «Invitado» cuando
 * el envío falló, y el equipo ve el resultado en un aviso.
 */
export async function cambiarEstadoPostulacionAction(fd: FormData): Promise<void> {
  if (!(await esStaff())) return;
  const id = fd.get("id")?.toString() ?? "";
  const estado = fd.get("estado")?.toString() ?? "";
  const filtro = fd.get("filtro")?.toString() ?? "";
  if (!id || !ESTADOS.has(estado)) return;

  const { data, error } = await supabaseAdmin
    .from("postulaciones")
    .update({ estado })
    .eq("id", id)
    .select("nombre, email")
    .maybeSingle();
  if (error || !data) {
    console.error("[postulacion] cambiar estado", error?.code ?? error?.message ?? "no encontrada");
    volverAPostulaciones("error", filtro);
  }

  if (estado !== "aceptada") volverAPostulaciones(estado, filtro);

  const enlace = `${urlPanel()}/signup`;
  const enviado = await enviarCorreo({
    to: [data.email],
    replyTo: destinatariosAviso()[0],
    subject: "Quedaste en el programa fundador de Avantia",
    text: `Hola ${data.nombre},\n\nTu postulación fue aceptada. Crea tu cuenta con este mismo correo (${data.email}), con contraseña o con Google:\n${enlace}\n\nSi tienes dudas, responde este correo.\n\nEquipo Avantia`,
    html: `<p>Hola ${escaparHtml(data.nombre)},</p><p>Tu postulación fue aceptada. Crea tu cuenta con este mismo correo (<b>${escaparHtml(data.email)}</b>), con contraseña o con Google.</p><p><a href="${enlace}">Crear mi cuenta</a></p><p>Si tienes dudas, responde este correo.</p><p>Equipo Avantia</p>`,
  });
  if (enviado) {
    await supabaseAdmin.from("postulaciones").update({ invitado_en: new Date().toISOString() }).eq("id", id);
  }
  volverAPostulaciones(enviado ? "aceptada_enviada" : "aceptada_sin_correo", filtro);
}
