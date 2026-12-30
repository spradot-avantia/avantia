# 042 · IA al crear el curso, no al estudiarlo, y control de su costo

- **Fecha:** 2026-11-15
- **Estado:** Propuesta (espera aprobación de Samuel; condiciona la implementación de B-31)

## Contexto
- **El planteamiento del 15-nov** ([Planteamiento_Avantia](https://drive.google.com/file/d/1qErnUKyfrRh2krzxFkj9aYhIpU-iYXS0/view), sección 3.1) fija una regla: *la IA le quita trabajo mecánico al experto; nunca le quita el pensar al alumno*. Hay evidencia de que la IA usada para obtener respuestas daña el aprendizaje, mientras que un tutor diseñado para guiar no lo daña (Bastani et al. 2025; Kestin et al. 2025; ambos parciales en `Mapa_afirmaciones.md`).
- **El costo de la IA lo asume Avantia** (modelo de cobro: ADR 041, fuera del repo). El costo de un LLM es variable y depende del uso. Si ese uso crece con la cantidad de alumnos (un chat para el alumno), el costo por academia es impredecible y puede superar la cuota.
- **Estado actual del código:**
  - `lib/ai/generarCurso.ts` es un esqueleto: no llama a ningún modelo.
  - `app/api/ai/generar-curso` es el único endpoint de IA permitido (CLAUDE.md).
  - El contrato de salida y `normalizarCursoGenerado` ya existen (ADR 029, F3).
- **Lo que se le envía al proveedor:** solo el contenido del experto, nunca datos de alumnos. Aun así, es una transferencia internacional de datos del experto (Ley 21.719, art. 27).

## Decisión (propuesta)
1. **La IA se usa al crear el curso, no al estudiarlo.**
   - El resultado (estructura, preguntas de repaso, explicaciones) se guarda en la base y se sirve igual a todos los alumnos.
   - El costo crece con el contenido del experto, no con sus alumnos.
   - **No hay chat ni tutor de IA para el alumno en el MVP.** Si llega, será con un ADR propio, como complemento de plan y con tope de uso.
2. **El experto revisa y aprueba todo lo que propone la IA.**
   - Nada generado llega al alumno sin la aprobación del experto.
   - Las preguntas propuestas deben incluir preguntas de aplicación, no solo de memoria.
3. **Fase 0, sin costo de IA (primero):**
   - **Importar preguntas** pegando un texto con un formato simple y documentado.
   - **Instrucción recomendada:** se le da al experto para que genere las preguntas en la IA que ya usa.
   - **Qué valida:** con los expertos fundadores, si quieren ayuda de IA antes de pagarla.
4. **Fase 1, IA integrada (cuando la fase 0 muestre demanda):**
   - **Proveedor:** Anthropic (API de Claude), a través del módulo único `lib/ai/`.
   - **Endpoint:** se mantiene la regla de **un solo endpoint**. `generar-curso` recibe el tipo de tarea (estructura del curso o preguntas de una lección) y no se crean rutas nuevas de IA.
   - **Modelo:** se elige midiendo, no por intuición.
     - Comparar Claude Haiku 5.5 y Claude Sonnet 5.5 sobre 10 lecciones reales de un experto fundador.
     - Elegir el más barato cuyas preguntas el experto aprueba sin reescribir en una proporción aceptable (⚠️ umbral por fijar).
     - Claude Opus 5.5 queda como techo de calidad de referencia.
5. **Controles de costo (obligatorios en la fase 1):**
   - **Cuota mensual de generaciones por academia.**
     - Se controla en el endpoint antes de llamar al modelo.
     - El contador vive en una tabla nueva con `tenant_id`, RLS por tenant e índice que empieza por `tenant_id`.
     - La cuota por plan queda ⚠️ por fijar junto con el precio (ADR 041).
   - **No regenerar lo que no cambió:** se guarda una huella (hash) del contenido de la lección.
   - **Lotes:** procesamiento por lotes de la API (mitad de precio) para lo que no es urgente, con aviso al experto cuando termina.
   - **Caché:** caché de las instrucciones fijas (prompt caching).
   - **Registro por academia:** tokens de entrada y salida de cada llamada (`usage`), para conocer el costo real antes de fijar precios.
   - **Tope de gasto** a nivel de organización en la consola del proveedor, como red de seguridad.
6. **Datos:**
   - Se envía solo el contenido del experto, sin datos personales de alumnos.
   - El proveedor se agrega a la lista de encargados de la política de privacidad, con su acuerdo de tratamiento de datos.
   - La clave de API vive solo en variables de entorno.

## Orden de magnitud del costo
Estimación con precios de lista al 3-nov-2026; ~3.000 tokens de entrada y ~1.500 de salida por lección, sin contar el razonamiento del modelo:

| Modelo | Por lección | Curso de 10 lecciones, regenerado 3 veces |
|---|---|---|
| Haiku 5.5 | ~US$0,001 | ~US$0,03 |
| Sonnet 5.5 | ~US$0,02 | ~US$0,60 |
| Opus 5.5 | ~US$0,04 | ~US$1,30 |
| DeepSeek V4.1 Flash (horario normal / valle) | ~US$0,003 / ~US$0,0014 | ~US$0,08 / ~US$0,04 |
| DeepSeek V4 Pro (horario normal / valle) | ~US$0,01 / ~US$0,005 | ~US$0,30 / ~US$0,15 |
| Kimi K2.6 | ~US$0,009 | ~US$0,27 |
| Kimi K3.1 Pro | ~US$0,02 | ~US$0,63 |

**Fuentes de los precios:**
- **Claude:** lista de Anthropic al 3-nov-2026 (Haiku 5.5 US$0,10/0,50; Sonnet 5.5 US$2/10; Opus 5.5 US$4/20 por millón de tokens de entrada/salida).
- **DeepSeek:** página oficial de precios, revisada el 15-nov-2026.
  - Flash: US$0,30/1,20 en horario normal.
  - Pro: US$1,32/3,96 en horario normal.
  - El horario valle cuesta la mitad. El horario normal es de 01:00 a 04:00 y de 06:00 a 10:00 UTC, de lunes a viernes.
- **Kimi:** agregadores, *parcial*, porque la página oficial no mostró las tablas.
  - K2.6: US$0,95/4.
  - K3.1 Pro: US$2/10.
  - La serie K2 deja de estar disponible para usuarios nuevos el 31-oct-2026 y se retira a fines de diciembre de 2026, según la documentación oficial.

**Lectura:**
- **El costo no decide el proveedor.** Con cualquiera de estos modelos, un curso cuesta centavos o, como mucho, alrededor de un dólar.
- **Haiku 5.5 es incluso más barato** que las opciones de DeepSeek y Kimi a precio de lista.
- **Lo que decide:**
  1. **Calidad de las preguntas en español:** se mide en la misma prueba de 10 lecciones, sumando un modelo de DeepSeek o de Kimi si se quiere.
  2. **Jurisdicción de los datos.**
- **Jurisdicción de los datos:**
  - Las API directas de DeepSeek y Moonshot (Kimi) son de empresas chinas. ⚠️ Confirmar en sus políticas dónde procesan los datos.
  - Enviarles el contenido del experto es una transferencia internacional (Ley 21.719, art. 27), con cláusulas tipo frente a una empresa de otra jurisdicción. Además, el contenido del curso es propiedad intelectual del experto.
  - Si se quisieran esos modelos, la alternativa es usar sus **pesos abiertos alojados por un proveedor de EE. UU. o Europa**, con otros precios (⚠️ por cotizar).
- **Requisito técnico, cualquiera sea el proveedor:** todo pasa por `lib/ai/`, para poder cambiarlo sin tocar el resto de la app.

Todos los montos son hipótesis: se reemplazan por el costo medido con el registro de `usage`.

## Alternativas descartadas
- **Chat de IA para el alumno incluido en la suscripción:**
  - el costo crece con cada alumno y cada mensaje;
  - sin límites, la evidencia indica que puede dañar el aprendizaje.
- **Cobrar la IA por uso (créditos pagados) desde el inicio:** agrega fricción y complejidad de cobro mientras el cobro con Mercado Pago está en pausa. Se puede revisar si la cuota no alcanza.
- **Que el experto traiga su propia clave de API:**
  - el costo queda en cero para Avantia, pero es una barrera técnica para un experto no técnico;
  - expone una clave de terceros que habría que custodiar.

  Podría servir para agencias más adelante.
- **Varios endpoints de IA:** rompe la regla de CLAUDE.md y dispersa el control de costos.
- **Integrar IA sin la fase 0:** pagaríamos por una función cuya demanda no está validada.

## Consecuencias
- **B-31:** se implementa en dos pasos.
  1. El importador de preguntas (fase 0), un ítem nuevo del backlog.
  2. La llamada real con cuota, registro y comparación de modelos (fase 1).
- **Fase 1:** requiere una migración nueva (tabla de uso de IA por academia, con RLS), aplicada primero en dev, y actualizar `schema.sql` y `docs/arquitectura`.
- **Si la fase 0 muestra que los expertos no quieren ayuda de IA,** la fase 1 se posterga, sin costo hundido.
- **Si el costo medido supera lo estimado,** o la cuota no calza con el precio, se reemplaza este ADR por uno nuevo.
