# 047 — Cuenta de Mercado Pago de cada academia por OAuth

- **Fecha:** 2026-11-19
- **Estado:** Propuesta (pendiente de aprobación de Samuel). Implementa el punto 2 del [ADR 020](020-pasarela-de-pago-mercado-pago.md) y levanta la limitación principal del [ADR 046](046-checkout-pro-cuenta-de-prueba-en-dev.md). Depende de aprobar el [ADR 041](041-modelo-de-precios.md) (Q7) y de confirmar Chile y Mercado Pago (Q10).

## Contexto

El cobro con Checkout Pro funciona en dev de punta a punta (ADR 046, B-22): aprobado, rechazado, reintento, webhook con firma y `quality_evaluation` 91/73. Pero usa **una sola cuenta**: en producción todo el dinero llegaría a Avantia. Cada academia necesita cobrar en su propia cuenta. La documentación oficial de Chile confirma OAuth con *authorization code*, PKCE opcional (recomendado), `access_token` de 180 días y `refresh_token` renovable ([obtener token](https://www.mercadopago.cl/developers/es/docs/security/oauth/creation), [renovar](https://www.mercadopago.cl/developers/es/docs/security/oauth/renewal)).

## Decisión (propuesta)

1. **Una app de Avantia** en Mercado Pago (`MERCADOPAGO_CLIENT_ID`, `MERCADOPAGO_CLIENT_SECRET`, secreto del webhook), con una única `redirect_uri` estática en el host del panel: `/api/pagos/mercadopago/callback`.
2. **Conectar desde «Cobros»** (`/configuracion/cobros`, solo dueño de la academia con sesión): `GET /api/pagos/mercadopago/conectar` toma el `tenant_id` **de la sesión**, genera `state` aleatorio y `code_verifier` (PKCE S256) en una cookie httpOnly de 10 min firmada, y redirige a `auth.mercadopago.cl/authorization`. El callback valida `state` contra la cookie y la sesión, canjea el `code` en `/oauth/token` y guarda la cuenta. Nada de esto pasa por el `middleware` (edge).
3. **Tabla `pasarela_cuentas`** (`tenant_id` único, `proveedor = 'mercadopago'`, `mp_user_id`, `access_token_cifrado`, `refresh_token_cifrado`, `expira_at`, `conectada_por`, fechas). RLS habilitada; el creador **no** lee los tokens (grants por columna: solo estado, `mp_user_id` y fechas). Los tokens solo los lee el backend con service role (el webhook no tiene sesión), y cada query filtra por `tenant_id`. Índice único `(tenant_id)` y `(proveedor, mp_user_id)`.
4. **Cifrado en la aplicación** con AES-256-GCM y una clave en variable de entorno (`PASARELA_CLAVE_CIFRADO`, 32 bytes, distinta en dev y producción). Rotación: versión de clave en el texto cifrado.
5. **Cobro con el token de la academia**: `iniciarPagoCurso` usa la cuenta del tenant; si no hay cuenta conectada, el curso con precio sigue el **pago manual** (igual que hoy sin token). Sin `marketplace_fee` (ADR 041).
6. **Webhook**: la notificación trae el `user_id` del vendedor → se busca la cuenta por `mp_user_id` → `Payment.get` con **su** token → se exige que `metadata.tenant_id` sea el de esa cuenta (además de las validaciones actuales). La firma usa el secreto de la app de Avantia.
7. **Renovación**: al usar el token, si vence en menos de 30 días se renueva con el `refresh_token` (y se guarda el nuevo par). Un cron semanal de Vercel renueva las cuentas sin uso. Si la renovación falla, «Cobros» muestra «Vuelve a conectar tu cuenta» y los cursos pasan a pago manual.
8. **Desconectar**: borra los tokens de la base y explica cómo revocar el acceso en Mercado Pago.
9. **Antes de Production**: formulario de homologación (`form_homologation`), credenciales reales de la app y verificación con una cuenta real de Chile.

## Alternativas descartadas

- **Pegar el access token del creador** (transición del ADR 020): más rápido, pero manejamos credenciales completas de un tercero sin revocación limpia y sin renovación. Solo si OAuth se atrasa y hay que cobrar a 1–2 design partners.
- **Supabase Vault / pgsodium para los tokens**: cifra en la base, pero agrega funciones `security definer` y dependencia de una extensión; el cifrado en la aplicación con clave en Vercel es más simple y deja la base sin secretos en claro.
- **Marketplace con `marketplace_fee`**: no aplica con el modelo del ADR 041.
- **Cobrar todo en la cuenta de Avantia y liquidar**: Avantia quedaría como intermediario de fondos (ADR 020).

## Consecuencias

- Migración nueva (`pasarela_cuentas`, RLS, grants por columna) y actualización de `schema.sql` y `docs/arquitectura`.
- Variables nuevas: `MERCADOPAGO_CLIENT_ID`, `MERCADOPAGO_CLIENT_SECRET`, `PASARELA_CLAVE_CIFRADO`, `CRON_SECRET`. `MERCADOPAGO_ACCESS_TOKEN` (cuenta única) queda solo como modo demo en dev.
- Prueba en dev: la app de Avantia (cuenta principal) + un **segundo vendedor de prueba** que conecta su cuenta desde «Cobros»; el pago debe llegar a ese vendedor y no a Avantia.
- Si la academia no conecta su cuenta, se mantiene el pago manual.
- Riesgo: si se pierde `PASARELA_CLAVE_CIFRADO`, todas las academias deben volver a conectar.
