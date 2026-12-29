"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { enviarPostulacionAction } from "../../../lib/postulacion/actions";
import {
  DEDICACIONES,
  ESTADO_POSTULACION_INICIAL,
  HORAS_SEMANA,
  PLAZOS_PUBLICAR,
  SITUACIONES_ALUMNOS,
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
 * Postulación sin cuenta (ADR 014) con las preguntas del filtro del programa fundador.
 * `origen` es el código del enlace (?c=), ya validado en el servidor.
 */
export function FormPostulacion({ origen }: { origen: string }) {
  const [estado, accion] = useActionState(enviarPostulacionAction, ESTADO_POSTULACION_INICIAL);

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
  const e = estado.errores ?? {};
  const hayErrores = Object.keys(e).length > 0;

  return (
    <>
      <h1 className="au-title">Postula al programa fundador</h1>
      <p className="au-lede">Sin crear cuenta y en menos de dos minutos. Si te aceptamos, te escribiremos para que te registres.</p>
      <form className="au-form" action={accion} noValidate>
        <div className="au-msg" aria-live="polite" aria-atomic="true">
          {estado.mensaje && <Callout tono="danger">{estado.mensaje}</Callout>}
          {!estado.mensaje && hayErrores && <Callout tono="danger">Revisa que hayas respondido todas las preguntas.</Callout>}
        </div>
        <Field id="p-nombre" label="Nombre" error={e.nombre}>
          <Input id="p-nombre" name="nombre" autoComplete="name" placeholder="Tu nombre" defaultValue={v.nombre} invalido={!!e.nombre} maxLength={80} required />
        </Field>
        <Field id="p-email" label="Correo" error={e.email}>
          <Input id="p-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="tu@correo.com" defaultValue={v.email} invalido={!!e.email} maxLength={254} required />
        </Field>
        <Opciones name="dedicacion" pregunta="¿A qué te dedicas hoy?" opciones={DEDICACIONES} valor={v.dedicacion} error={e.dedicacion} />
        <Field id="p-ensenas" label="¿Qué enseñas y a quién?" ayuda="Por ejemplo: finanzas personales para trabajadores independientes" error={e.ensenas}>
          <Input
            id="p-ensenas"
            name="ensenas"
            conAyuda
            defaultValue={v.ensenas}
            invalido={!!e.ensenas}
            maxLength={280}
            required
          />
        </Field>
        <Opciones name="alumnos" pregunta="¿Tienes hoy personas que quieren aprender contigo?" opciones={SITUACIONES_ALUMNOS} valor={v.alumnos} error={e.alumnos} />
        <Opciones name="publicar" pregunta="¿Cuándo podrías publicar tu primer curso?" opciones={PLAZOS_PUBLICAR} valor={v.publicar} error={e.publicar} />
        <Opciones name="horas" pregunta="¿Cuántas horas a la semana puedes dedicarle?" opciones={HORAS_SEMANA} valor={v.horas} error={e.horas} />
        <Field id="p-perfil" label="Tu LinkedIn o sitio web" opcional error={e.perfil}>
          <Input id="p-perfil" name="perfil" type="url" inputMode="url" autoComplete="url" placeholder="https://" defaultValue={v.perfil} invalido={!!e.perfil} maxLength={300} />
        </Field>
        <input type="hidden" name="origen" value={origen} />
        {/* Campo trampa para bots: oculto a personas y a lectores de pantalla. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
          <label>
            No llenar este campo
            <input type="text" name="sitio" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
        <Enviar />
        <p className="av-legal" style={{ textAlign: "center", margin: 0 }}>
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
