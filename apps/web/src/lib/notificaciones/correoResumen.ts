// Correo del resumen diario al creador (ADR 049). Una columna de 520 px que se lee en el celular;
// mismo armado que lib/alumno/correos.ts (estilos en línea: los clientes de correo no leen tokens CSS).
import { escaparHtml } from "../email/resend";
import { asunto, titulares, type GrupoPersonas, type Resumen } from "./resumenReglas";

export interface DatosCorreo {
  academia: string;
  color: string;
  /** URL base del panel, sin barra final. */
  panel: string;
}

interface Seccion {
  titulo: string;
  tono: string;
  lineas: { texto: string; detalle?: string; url: string }[];
  resto?: { n: number; url: string };
}

const ROJO = "#b42318";
const NARANJA = "#b54708";
const AZUL = "#175cd3";

function personas(g: GrupoPersonas, panel: string, titulo: string, tono: string): Seccion | null {
  if (!g.total) return null;
  return {
    titulo: `${titulo} (${g.total})`,
    tono,
    lineas: g.personas.map((p) => ({ texto: p.nombre, detalle: p.detalle, url: `${panel}/estudiantes?alumno=${encodeURIComponent(p.alumnoId)}` })),
    resto: g.total > g.personas.length ? { n: g.total - g.personas.length, url: `${panel}/estudiantes` } : undefined,
  };
}

export function secciones(r: Resumen, panel: string): Seccion[] {
  const s: (Seccion | null)[] = [
    personas(r.lesCuesta, panel, "Les cuesta el contenido", ROJO),
    personas(r.sinEntrar, panel, "No han entrado", ROJO),
    personas(r.seVan, panel, "Se están yendo", NARANJA),
    r.temas.length
      ? {
          titulo: "Temas que cuestan más",
          tono: NARANJA,
          lineas: r.temas.map((t) => ({
            texto: `${t.modulo} · ${t.curso}`,
            detalle: `${t.acierto} % de acierto al primer intento (${t.alumnos} ${t.alumnos === 1 ? "estudiante" : "estudiantes"})`,
            url: t.cursoId ? `${panel}/analitica?curso=${encodeURIComponent(t.cursoId)}` : `${panel}/analitica`,
          })),
        }
      : null,
    r.porRevisar || r.porActivar
      ? {
          titulo: "Te esperan",
          tono: AZUL,
          lineas: [
            ...(r.porRevisar ? [{ texto: `${r.porRevisar} ${r.porRevisar === 1 ? "entrega" : "entregas"} por revisar`, url: `${panel}/revisiones` }] : []),
            ...(r.porActivar ? [{ texto: `${r.porActivar} ${r.porActivar === 1 ? "inscripción" : "inscripciones"} por activar`, url: `${panel}/estudiantes` }] : []),
          ],
        }
      : null,
  ];
  return s.filter((x): x is Seccion => x !== null);
}

export function armarCorreoResumen(r: Resumen, d: DatosCorreo): { asunto: string; html: string; text: string } {
  const color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#2563eb";
  const lista = secciones(r, d.panel);
  const contexto = `En las últimas 24 h: ${r.nuevos} ${r.nuevos === 1 ? "inscripción nueva" : "inscripciones nuevas"} y ${r.activosAyer} ${r.activosAyer === 1 ? "estudiante activo" : "estudiantes activos"}.`;
  const e = escaparHtml;
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1a1d23">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:12px;padding:24px">
<tr><td style="font-size:15px;font-weight:700;color:${color}">${e(d.academia)}</td></tr>
<tr><td style="padding-top:12px;font-size:22px;font-weight:700;line-height:1.3">Tu academia hoy</td></tr>
<tr><td style="padding-top:8px;font-size:15px;line-height:1.5">${e(titulares(r).join(" · "))}</td></tr>
${lista
  .map(
    (s) => `<tr><td style="padding-top:24px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:${s.tono}">${e(s.titulo)}</td></tr>
${s.lineas
  .map(
    (l) => `<tr><td style="padding-top:10px;font-size:15px;line-height:1.45"><a href="${e(l.url)}" style="color:#1a1d23;font-weight:700;text-decoration:underline">${e(l.texto)}</a>${l.detalle ? `<br><span style="color:#4b5563;font-size:14px">${e(l.detalle)}</span>` : ""}</td></tr>`,
  )
  .join("\n")}
${s.resto ? `<tr><td style="padding-top:8px;font-size:14px"><a href="${e(s.resto.url)}" style="color:${color}">y ${s.resto.n} más</a></td></tr>` : ""}`,
  )
  .join("\n")}
<tr><td style="padding-top:24px;font-size:14px;color:#4b5563;line-height:1.5">${e(contexto)}</td></tr>
<tr><td style="padding-top:20px"><a href="${e(d.panel)}/inicio" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:8px">Abrir mi academia</a></td></tr>
<tr><td style="padding-top:16px;font-size:12px;color:#6b7280;line-height:1.5">Resumen diario de Avantia (piloto). Te llega solo cuando hay algo que pide tu atención.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    `${d.academia} · Tu academia hoy`,
    titulares(r).join(" · "),
    ...lista.map(
      (s) =>
        `${s.titulo}\n` +
        s.lineas.map((l) => `- ${l.texto}${l.detalle ? ` (${l.detalle})` : ""}: ${l.url}`).join("\n") +
        (s.resto ? `\n- y ${s.resto.n} más: ${s.resto.url}` : ""),
    ),
    contexto,
    `Abrir mi academia: ${d.panel}/inicio`,
  ].join("\n\n");
  return { asunto: asunto(r, d.academia), html, text };
}
