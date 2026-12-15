# ADR 050 — Migración a Next.js 16 y React 19

- **Fecha:** 2026-12-15
- **Estado:** Aceptada (2026-12-15)

## Contexto

`npm audit` (B-61) marcó `next` 14.2 como crítico. Hay unos 26 avisos, varios en piezas que usamos: Server Actions, Server Components, middleware y rewrites. La rama 14 ya no recibe parches y la única versión corregida es la 16.5.1. Next 16 exige React 19 y quita `next lint`. Además, `eslint-config-next` 16 necesita ESLint 9 con configuración plana.

## Decisión

1. Subir a `next` 16.5.1, `react` y `react-dom` 19, `@types/react` 19, `eslint` 9 y `eslint-config-next` 16.5.1.
2. APIs de request asíncronas:
   - Usar `await` con `cookies()`, `headers()`, `params` y `searchParams`. El codemod oficial cambió 41 archivos.
   - `createSupabaseServerClient()` pasa a ser `async`.
   - Los helpers que leen `headers()` también pasan a ser `async`: `hostActual`, `rutaActual`, `origenPublico`, `claveCliente` e `ipCliente`.
3. **Se mantiene `middleware.ts` en edge**, aunque Next 16 lo da por obsoleto. Su reemplazo, `proxy.ts`, solo corre en Node, y CLAUDE.md exige que el middleware corra en edge. Cambiar de runtime es otra decisión. Se revisará cuando Next anuncie la fecha en que lo quita o publique un proxy compatible con edge.
4. Un archivo de `/public` pedido sin `Host` pasa el middleware sin reescribirse. Next 16 pide así las imágenes que optimiza `next/image`; sin este cambio terminaban en 404 (visto con `next start`).
5. Cambiar `useFormState` (`react-dom`) por `useActionState` (`react`). React 19 vacía el formulario al enviarlo. Por eso las acciones del alumno (registro, ingreso, recuperar, nombre y correo) devuelven lo escrito, sin contraseñas, en `EstadoForm.valores`, y los campos lo reciben como `defaultValue`. El panel del creador ya usaba este patrón.
6. ESLint pasa a configuración plana (`eslint.config.mjs`) y el script `lint` queda como `eslint .`. Las reglas nuevas de `react-hooks` v7 (`set-state-in-effect`, `refs`, `purity` y `error-boundaries`) y `@next/next/no-html-link-for-pages` se apagan, para no cambiar comportamiento en esta migración. Corregirlas queda en B-62.
7. El build usa Turbopack, que en Next 16 es el valor por defecto.

## Alternativas descartadas

- **Quedarse en 14.2 y depender de las mitigaciones de Vercel:** no cubren todos los avisos, y la rama no recibirá más correcciones.
- **Pasar a Next 15:** sigue exigiendo React 19 y las APIs asíncronas, pero sin corregir los avisos que solo se arreglan en 16.
- **Renombrar a `proxy.ts`:** cambia el runtime de edge a Node en cada request. Queda fuera de esta migración.
- **Envolver las acciones del alumno en el cliente para recordar lo escrito:** rompe el envío antes de que la página hidrate. Un formulario enviado sin JS caería en un GET con la contraseña en la URL.

## Consecuencias

- Al navegar, la caché del router en el cliente ya no reutiliza páginas dinámicas: el `staleTime` dinámico baja de 30 s a 0. Los datos se ven más frescos, a costa de algunas peticiones más.
- `fetch` y los handlers GET dejan de cachearse por defecto. Hoy no afecta: en el servidor solo hay un POST a Resend.
- `next build` ya no corre lint. El CI ya ejecuta `npm run lint` como paso aparte.
- `next-env.d.ts` y `tsconfig.json` los reescribió Next: `jsx: react-jsx` y tipos de `.next/types`.
- Al compilar aparece el aviso de `middleware` obsoleto. Es esperado y se mantiene a propósito.
- Probado con `next start`:
  - Panel: login con error, redirección a `/login` y manifest.
  - Sitio de la academia: inicio, ingresar, registro, 404 y redirección de `/aprender`.
  - Cron con `?simular=1` e imágenes sin 404.
- **No probado:** el panel con sesión real (no hay credenciales de creador en dev), el e2e de Playwright, el pago y un preview en Vercel.
