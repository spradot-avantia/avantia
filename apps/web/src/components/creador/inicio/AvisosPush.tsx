"use client";

// Activa los avisos push del resumen diario en este dispositivo (ADR 049).
import { useEffect, useState } from "react";
import { guardarSuscripcionPush, quitarSuscripcionPush } from "../../../lib/notificaciones/actions";
import { Button } from "../Button";
import "./inicio.css";

type Estado = "cargando" | "no_soportado" | "instalar_ios" | "bloqueado" | "inactivo" | "activo";

function claveVapid(base64: string): Uint8Array {
  const b64 = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function esIosSinInstalar(): boolean {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalado = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !instalado;
}

export function AvisosPush({ clavePublica }: { clavePublica: string }) {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setEstado(esIosSinInstalar() ? "instalar_ios" : "no_soportado");
        return;
      }
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await navigator.serviceWorker.register("/sw-panel.js");
      const sub = await reg.pushManager.getSubscription();
      setEstado(sub ? "activo" : "inactivo");
    })().catch(() => setEstado("no_soportado"));
  }, []);

  async function activar() {
    setOcupado(true);
    setError(null);
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") return setEstado(permiso === "denied" ? "bloqueado" : "inactivo");
      const reg = await navigator.serviceWorker.register("/sw-panel.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveVapid(clavePublica) as BufferSource }));
      const r = await guardarSuscripcionPush(sub.toJSON());
      if (!r.ok) {
        await sub.unsubscribe();
        return setError(r.error);
      }
      setEstado("activo");
    } catch {
      setError("No pudimos activar los avisos en este navegador.");
    } finally {
      setOcupado(false);
    }
  }

  async function desactivar() {
    setOcupado(true);
    setError(null);
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) {
        await quitarSuscripcionPush(sub.endpoint);
        await sub.unsubscribe();
      }
      setEstado("inactivo");
    } catch {
      setError("No pudimos desactivar los avisos. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  if (estado === "cargando" || estado === "no_soportado") return null;

  return (
    <section className="ci-card" aria-labelledby="ci-avisos-t">
      <h2 className="ci-card__title" id="ci-avisos-t">
        Avisos en este dispositivo
      </h2>
      <p className="ci-card__text" aria-live="polite">
        {estado === "activo" && "Activados: cada mañana te avisamos si alguien no ha entrado o le cuesta el contenido."}
        {estado === "inactivo" && "Recibe cada mañana un aviso con quién no ha entrado, a quién le cuesta el contenido y qué tienes por revisar."}
        {estado === "bloqueado" && "Bloqueaste las notificaciones de este sitio. Actívalas en los ajustes del navegador y vuelve a esta página."}
        {estado === "instalar_ios" &&
          "En iPhone, primero instala el panel: toca Compartir y luego «Agregar a pantalla de inicio». Abre Avantia desde ese ícono y activa los avisos aquí."}
      </p>
      {error && (
        <p className="ci-muted" role="alert">
          {error}
        </p>
      )}
      {(estado === "inactivo" || estado === "activo") && (
        <div className="ci-actions">
          {estado === "inactivo" ? (
            <Button onClick={activar} disabled={ocupado}>
              {ocupado ? "Activando…" : "Activar avisos"}
            </Button>
          ) : (
            <Button variante="ghost" onClick={desactivar} disabled={ocupado}>
              {ocupado ? "Desactivando…" : "Desactivar en este dispositivo"}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
