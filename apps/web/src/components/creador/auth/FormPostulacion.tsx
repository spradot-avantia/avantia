"use client";

import { useActionState, useRef, useState, type KeyboardEvent } from "react";
import { useFormStatus } from "react-dom";
import { enviarPostulacionAction } from "../../../lib/postulacion/actions";
import {
  DEDICACIONES,
  ESTADO_POSTULACION_INICIAL,
  HORAS_SEMANA,
  PLAZOS_PUBLICAR,
  SITUACIONES_ALUMNOS,
  type EstadoPostulacion,
  type ValoresPostulacion,
} from "../../../lib/postulacion/validacion";
import { agendaHref } from "../../marketing/content";
import { Button } from "../Button";
import { Callout } from "../Callout";
import { Field, Input } from "../Field";

function Enviar() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" bloque className="av-btn--lg" disabled={pending} aria-busy={pending}>
      {pending ? "Enviando…" : "Enviar postulación"}
    </Button>
  );
}

/** Pregunta de selección única: tarjetas de opción grandes (44 px o más) con su error debajo. */
function Opciones({
  name,
  pregunta,
  opciones,
  valor,
  error,
}: {
  name: string;
  pregunta: string;
  opciones: readonly { value: string; label: string }[];
  valor: string;
  error?: string;
}) {
  return (
    <fieldset className="au-grupo" aria-describedby={error ? `p-${name}-error` : undefined} aria-invalid={error ? true : undefined}>
      <legend className="cr-field__label">{pregunta}</legend>
      <div className="au-opciones">
        {opciones.map((o) => (
          <label key={o.value} className="au-opcion">
            <input type="radio" name={name} value={o.value} defaultChecked={valor === o.value} required />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <span className="cr-field__error" id={`p-${name}-error`} role="alert">
          {error}
        </span>
      )}
    </fieldset>
  );
}

const VACIO: ValoresPostulacion = { nombre: "", email: "", dedicacion: "", ensenas: "", alumnos: "", publicar: "", horas: "", perfil: "" };

/**
 * En el celular el formulario va en 3 pasos con barra de progreso; desde 641 px se ve completo,
 * como siempre. Todos los campos están siempre en el formulario (los pasos solo ocultan), así que
 * se envía una sola vez y el servidor valida todo igual que antes.
 */
const PASOS = [
  { titulo: "Tus datos", campos: ["nombre", "email"] },
  { titulo: "Lo que enseñas", campos: ["dedicacion", "ensenas"] },
  { titulo: "Tu disponibilidad", campos: ["alumnos", "publicar", "horas", "perfil"] },
] as const;
const ULTIMO = PASOS.length - 1;
const MOVIL = "(max-width: 640px)";

/** Mensajes del navegador para los campos obligatorios de los pasos 1 y 2 (los mismos del servidor). */
const MENSAJE_FALTA: Record<string, string> = {
  nombre: "Escribe tu nombre.",
  email: "Escribe tu correo.",
  dedicacion: "Elige a qué te dedicas hoy.",
  ensenas: "Cuéntanos qué enseñas y a quién.",
};

function primerPasoConError(errores: Record<string, string>): number {
  const i = PASOS.findIndex((p) => p.campos.some((c) => errores[c]));
  return i === -1 ? 0 : i;
}

/**
 * Postulación sin cuenta (ADR 014) con las preguntas del filtro del programa fundador.
 * `origen` es el código del enlace (?c=), ya validado en el servidor.
 */
export function FormPostulacion({ origen }: { origen: string }) {
  const [estado, accion] = useActionState(enviarPostulacionAction, ESTADO_POSTULACION_INICIAL);
  const [paso, setPaso] = useState(0);
  const [erroresPaso, setErroresPaso] = useState<Record<string, string>>({});
  const [estadoVisto, setEstadoVisto] = useState<EstadoPostulacion>(estado);
  const formRef = useRef<HTMLFormElement>(null);
  const tituloRef = useRef<HTMLParagraphElement>(null);

  // Si el servidor devuelve errores, se vuelve al primer paso que tenga uno.
  if (estado !== estadoVisto) {
    setEstadoVisto(estado);
    setErroresPaso({});
    if (estado.errores) setPaso(primerPasoConError(estado.errores));
  }

  if (estado.ok) {
    const agenda = agendaHref();
    const externo = agenda.startsWith("http");
    return (
      <>
        <h1 className="au-title">Recibimos tu postulación</h1>
        <p className="au-lede" role="status">
          Te respondemos en menos de 48 horas.
        </p>
        <div className="au-box">
          <b>¿Prefieres conversar antes?</b>
          <a className="av-btn av-btn--primary av-btn--lg" href={agenda} {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            Agenda 20 minutos
          </a>
        </div>
      </>
    );
  }

  const v = estado.valores ?? VACIO;
  const e = { ...(estado.errores ?? {}), ...erroresPaso };
  const hayErrores = Object.keys(estado.errores ?? {}).length > 0;

  function irA(n: number) {
    setPaso(n);
    // Arriba del formulario y el foco en el título del paso, para lectores de pantalla.
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      tituloRef.current?.focus({ preventScroll: true });
    });
  }

  /** Revisa los campos obligatorios del paso actual antes de avanzar (los del paso 3 los revisa el servidor). */
  function siguiente() {
    const form = formRef.current;
    if (!form) return;
    const faltan: Record<string, string> = {};
    for (const campo of PASOS[paso].campos) {
      const mensaje = MENSAJE_FALTA[campo];
      if (!mensaje) continue;
      const el = form.elements.namedItem(campo);
      const valor = el && "value" in el ? String(el.value).trim() : "";
      if (!valor) faltan[campo] = mensaje;
      // Más estricto que el del navegador (que acepta "ana@correo"), como el del servidor.
      else if (campo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) faltan[campo] = "Revisa tu correo: parece que le falta algo.";
    }
    setErroresPaso(faltan);
    if (Object.keys(faltan).length > 0) {
      const primero = form.querySelector<HTMLElement>(`[name="${Object.keys(faltan)[0]}"]`);
      primero?.focus();
      return;
    }
    irA(paso + 1);
  }

  // En el celular, Enter en un campo de texto avanza de paso en vez de enviar a medias.
  function alPresionar(ev: KeyboardEvent<HTMLFormElement>) {
    const t = ev.target as HTMLElement;
    if (ev.key !== "Enter" || t.tagName !== "INPUT" || paso === ULTIMO) return;
    if (!window.matchMedia(MOVIL).matches) return;
    ev.preventDefault();
    siguiente();
  }

  return (
    <>
      <h1 className="au-title">Postula al programa fundador</h1>
      <p className="au-lede">Sin crear cuenta y en menos de dos minutos. Si te aceptamos, te escribiremos para que te registres.</p>
      <form ref={formRef} className="au-form au-pasos" data-paso={paso} action={accion} onKeyDown={alPresionar} noValidate>
        <div className="au-progreso">
          <p className="au-progreso__txt" ref={tituloRef} tabIndex={-1}>
            Paso {paso + 1} de {PASOS.length} · {PASOS[paso].titulo}
          </p>
          <div
            className="au-progreso__barra"
            role="progressbar"
            aria-label="Avance de la postulación"
            aria-valuemin={1}
            aria-valuemax={PASOS.length}
            aria-valuenow={paso + 1}
          >
            <span style={{ width: `${((paso + 1) / PASOS.length) * 100}%` }} />
          </div>
        </div>
        <div className="au-msg" aria-live="polite" aria-atomic="true">
          {estado.mensaje && <Callout tono="danger">{estado.mensaje}</Callout>}
          {!estado.mensaje && hayErrores && <Callout tono="danger">Revisa que hayas respondido todas las preguntas.</Callout>}
        </div>

        <div className="au-paso" data-activo={paso === 0}>
          <Field id="p-nombre" label="Nombre" error={e.nombre}>
            <Input id="p-nombre" name="nombre" autoComplete="name" placeholder="Tu nombre" defaultValue={v.nombre} invalido={!!e.nombre} maxLength={80} required />
          </Field>
          <Field id="p-email" label="Correo" error={e.email}>
            <Input id="p-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="tu@correo.com" defaultValue={v.email} invalido={!!e.email} maxLength={254} required />
          </Field>
        </div>

        <div className="au-paso" data-activo={paso === 1}>
          <Opciones name="dedicacion" pregunta="¿A qué te dedicas hoy?" opciones={DEDICACIONES} valor={v.dedicacion} error={e.dedicacion} />
          <Field id="p-ensenas" label="¿Qué enseñas y a quién?" ayuda="Por ejemplo: finanzas personales para trabajadores independientes" error={e.ensenas}>
            <Input id="p-ensenas" name="ensenas" conAyuda defaultValue={v.ensenas} invalido={!!e.ensenas} maxLength={280} required />
          </Field>
        </div>

        <div className="au-paso" data-activo={paso === 2}>
          <Opciones name="alumnos" pregunta="¿Tienes hoy personas que quieren aprender contigo?" opciones={SITUACIONES_ALUMNOS} valor={v.alumnos} error={e.alumnos} />
          <Opciones name="publicar" pregunta="¿Cuándo podrías publicar tu primer curso?" opciones={PLAZOS_PUBLICAR} valor={v.publicar} error={e.publicar} />
          <Opciones name="horas" pregunta="¿Cuántas horas a la semana puedes dedicarle?" opciones={HORAS_SEMANA} valor={v.horas} error={e.horas} />
          <Field id="p-perfil" label="Tu LinkedIn o sitio web" opcional error={e.perfil}>
            <Input id="p-perfil" name="perfil" type="url" inputMode="url" autoComplete="url" placeholder="https://" defaultValue={v.perfil} invalido={!!e.perfil} maxLength={300} />
          </Field>
        </div>

        <input type="hidden" name="origen" value={origen} />
        {/* Campo trampa para bots: oculto a personas y a lectores de pantalla. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
          <label>
            No llenar este campo
            <input type="text" name="sitio" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        {/* Navegación entre pasos: solo en el celular. */}
        <div className="au-nav-pasos">
          {paso > 0 && (
            <Button type="button" variante="secondary" className="av-btn--lg" onClick={() => irA(paso - 1)}>
              Atrás
            </Button>
          )}
          {paso < ULTIMO && (
            <Button type="button" className="av-btn--lg au-nav-pasos__sig" onClick={siguiente}>
              Siguiente
            </Button>
          )}
        </div>
        <div className="au-enviar">
          <Enviar />
        </div>
        <p className="av-legal au-pasos__legal" style={{ textAlign: "center", margin: 0 }}>
          Sin tarjeta y sin compromiso. Al enviar aceptas los <a href="/terminos">términos y condiciones</a> y la{" "}
          <a href="/privacidad">política de privacidad</a>.
        </p>
        <p className="au-alt">
          ¿Ya te aceptamos? <a href="/login">Ingresar</a> o <a href="/signup">crear mi cuenta</a>
        </p>
      </form>
    </>
  );
}
