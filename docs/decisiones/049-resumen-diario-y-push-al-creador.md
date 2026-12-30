# 049 — Resumen diario por correo y avisos push al creador

- **Fecha:** 2026-12-15
- **Estado:** Propuesta (piloto solo en la academia de Samuel)

## Contexto

Las señales sobre los estudiantes ya se calculan, pero solo se ven si el creador entra al panel: «Necesitan ayuda» (dominio bajo, avanzó rápido sin dominar, sin entrar; B-53 y B-55), «Temas que cuestan más», entregas por revisar e inscripciones por activar. Samuel pide enterarse «al vuelo», desde el celular, de quién no ha entrado y quién tiene problemas con el contenido. Resend ya envía los correos transaccionales (`lib/email/resend.ts`). No hay cron, ni PWA, ni push.

## Decisión

1. **Un resumen diario por correo** (Resend), que se envía solo si hay algo que contar. Lo dispara un cron de Vercel (`/api/cron/resumen-diario`, protegido con `CRON_SECRET`), una vez al día cerca de las 8:00 de Chile. Agrupa:
   - **No han entrado:** inscripción activa hace 2 días o más y sin ninguna actividad.
   - **Se están yendo:** tuvieron actividad, llevan 7 días o más sin entrar y no han terminado.
   - **Les cuesta el contenido:** dominio < 60 % o avanzaron rápido sin dominar (las mismas reglas del Inicio).
   - **Temas que cuestan más:** módulos con acierto al primer intento < 70 % (mínimo 5 respuestas).
   - **Te esperan:** entregas por revisar e inscripciones por activar.
   - **Contexto:** nuevas inscripciones y estudiantes que entraron en las últimas 24 h.
2. **Avisos push web** al celular del creador. El panel se vuelve instalable (manifest y service worker solo en el panel, nunca en el sitio de la academia). El creador activa los avisos en «Inicio», una vez por dispositivo. El mismo cron envía un push breve con el conteo que abre `/inicio`. Se firma con VAPID y la librería `web-push`.
3. **La fuente es Supabase, no PostHog** (en línea con el ADR 040). El cron no tiene sesión: usa el cliente admin, recorre solo las academias del piloto y **cada query filtra por `tenant_id`** (reutiliza los mismos cargadores del Inicio, que reciben el contexto). Queda anotado en la lista blanca de `check-admin-imports.mjs`.
4. **Tablas nuevas** (migración 0027): `notificaciones_envios`, para no repetir el resumen del mismo día (el cron puede correr dos veces), y `push_suscripciones`, por usuario y academia. Ambas con `tenant_id`, RLS e índice que empieza por `tenant_id`.
5. **Piloto:** solo para las academias de `RESUMEN_DIARIO_ACADEMIAS` (slugs separados por coma). Sin la variable no se envía nada.

## Alternativas descartadas

- **WhatsApp Business:** obliga a usar plantillas aprobadas por Meta, a sumar un proveedor nuevo y a pagar por cada mensaje. Puede volver tras el piloto.
- **Alertas al instante por evento:** generan más ruido y más envíos. Primero hay que validar qué señales sirven.
- **Leer la API de PostHog para el resumen:** el ADR 040 ya la descartó para el creador (aislamiento por tenant y límites del plan). Las señales finas de PostHog (clics repetidos, errores de interfaz) quedan para el equipo.
- **App nativa:** está fuera del alcance del MVP.

## Consecuencias

- **Variables nuevas en Vercel** (nunca en el repo): `CRON_SECRET`, `RESUMEN_DIARIO_ACADEMIAS`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT`. Opcional, solo en Preview (dev): `RESUMEN_DIARIO_COPIA` (correos separados por coma que reciben copia de cada resumen, para revisarlo; nunca en Production).
- **Los crons de Vercel solo corren en Production.** En dev el resumen se dispara a mano con el secreto. En el plan Hobby la hora es aproximada (dentro de la hora).
- **En iPhone, el push solo funciona si el panel está instalado** en la pantalla de inicio (iOS 16.4 o superior). En Android y escritorio funciona desde el navegador.
- **Las suscripciones vencidas** (404/410) se borran al enviar.
- **El resumen muestra el estado del día:** un estudiante que sigue sin entrar aparece todos los días hasta que entra. En el piloto se mide si eso es útil o ruido. Falta la opción para desactivar el resumen desde el panel antes de abrirlo a todos los creadores.
- **Dependencias nuevas:** `web-push` y `@types/web-push`.
