# Blog de Avantia: ideas con palabras clave y uso en LinkedIn

**Fecha:** 2026-12-15. **Objetivo:** tráfico orgánico desde Google hacia la landing y el programa fundador, y material reutilizable para LinkedIn.
**Convención:** *verificado* = leído en la fuente primaria; *hipótesis* = sin evidencia propia todavía.

## Límites (leer primero)

- **Los volúmenes de búsqueda no están medidos.** Las palabras clave salen de revisar qué rankea en Google y de cómo hablan los creadores. Antes de priorizar, valídalas en Google Keyword Planner (gratis con una cuenta de Ads, filtrando por Chile, México, Colombia y Argentina) y, cuando el blog tenga un mes, en Search Console.
- Revisión de resultados del 15-dic-2026: para «cómo vender cursos online» y «alternativas a Hotmart» rankean guías genéricas de Hotmart, Tiendanube, Hostinger y SendPulse, casi sin contenido para Chile ni sobre retención. **Hipótesis:** ahí hay espacio para un sitio nuevo si apunta a long tail local y a retención.
- Un dominio nuevo tarda meses en rankear. LinkedIn trae lectores desde el primer día; Google, después.

## Cómo está implementado

- Ruta `/blog` (índice) y `/blog/[slug]` (artículo), dentro de `apps/web/src/app/(marketing)`.
- Contenido en `apps/web/src/lib/blog/articulos.tsx` (JSX tipado, sin CMS). Para publicar: agregar un objeto `Articulo` al arreglo y revisar `npm test`, que valida el slug, el título SEO (≤ 60) y la descripción (≤ 160).
- Cada artículo trae canonical, Open Graph, JSON-LD `BlogPosting` y una entrada en `sitemap.xml`. En Preview no se indexa (`robots.ts`).
- Si el blog pasa de unos 15 artículos o lo escribe alguien que no programa, evaluar un CMS en un ADR.

## Plantilla de cada artículo

1. Palabra clave principal en el `tituloSeo`, en el H1 y en el primer párrafo.
2. Un «En resumen» de tres puntos (sirve para el fragmento destacado de Google y para el post de LinkedIn).
3. Los H2 escritos como preguntas que la gente busca.
4. Cada cifra con su fuente primaria al pie; lo no medido se dice («experiencia de creadores»).
5. Un CTA al final, al programa fundador, sin prometer funciones que no existen.
6. Separar siempre retención del alumno de retención del conocimiento.

## Pilares e ideas

Prioridad: **A** = escribir primero (intención cercana a elegir plataforma o alineada con el diferencial); **B** = después; **C** = oportunista.

### 1. Vender cursos online (intención comercial)

| # | Título tentativo | Palabra clave principal / secundarias | Tipo | P | Ángulo LinkedIn |
|---|---|---|---|---|---|
| 1 | Cómo vender cursos online en Chile: guía paso a paso | vender cursos online Chile / cobrar cursos online, plataforma cursos Chile | Guía | A | Carrusel «5 pasos» |
| 2 | Cuánto cobrar por un curso online: cómo ponerle precio | cuánto cobrar por un curso online / precio curso online | Guía | A | Pregunta abierta: «¿cómo le pusiste precio al tuyo?» |
| 3 | Cómo cobrar un curso con Mercado Pago | cobrar curso Mercado Pago / vender curso con Mercado Pago | Guía | A | Tutorial corto con captura |
| 4 | Boleta e impuestos al vender cursos online en Chile | impuestos cursos online Chile / boleta honorarios curso online | Guía | B | «Lo que nadie te dice antes de vender tu primer curso». Revisar con un contador antes de publicar |
| 5 | Cómo transformar tu experiencia profesional en un curso | convertir conocimiento en curso / crear curso online desde cero | Guía | B | Historia de un creador |

### 2. Retención y pedagogía (el diferencial)

| # | Título tentativo | Palabra clave principal / secundarias | Tipo | P | Ángulo LinkedIn |
|---|---|---|---|---|---|
| 6 | **Por qué tus alumnos no terminan tu curso online** (publicado) | alumnos no terminan curso online / tasa de finalización cursos online, abandono cursos online | Guía | A | Post de abajo |
| 7 | Cómo motivar a tus alumnos en un curso online | motivar alumnos curso online / engagement curso online | Guía | A | Lista de 5 tácticas |
| 8 | Práctica de recuperación: por qué un quiz enseña más que releer | práctica de recuperación / quiz en cursos online, retrieval practice | Guía | B | Dato del metaanálisis de Yang et al. 2021 (verificado en `Investigacion_Retencion.md`) |
| 9 | Curso a tu ritmo o con fechas: qué funciona mejor | curso autoguiado vs con fechas / cohortes curso online | Opinión | B | Encuesta en LinkedIn |
| 10 | Cuánto debe durar una lección en video | duración ideal video curso online / microlearning | Guía | B | Dato y gráfico simple. Buscar fuente primaria antes de citar cifras |
| 11 | Cómo hacer un quiz final que sí mida aprendizaje | quiz final curso / evaluación curso online | Guía | C | Ejemplo de preguntas buenas y malas |

### 3. Comparativas y alternativas (intención de cambio)

| # | Título tentativo | Palabra clave principal / secundarias | Tipo | P | Ángulo LinkedIn |
|---|---|---|---|---|---|
| 12 | Alternativas a Hotmart para vender cursos en Latinoamérica | alternativas a Hotmart / Hotmart vs, plataforma sin comisión | Guía | A | «Tabla honesta». Ser justo con los competidores; no tiene que ganar Avantia en todo |
| 13 | Udemy o tu propia academia: qué conviene en 2027 | Udemy vs academia propia / vender en Udemy conviene | Opinión | A | Usar el recorte de pagos (abajo) |
| 14 | Mejores plataformas para crear cursos online en español | plataformas para crear cursos online / LMS en español | Guía | B | Carrusel comparativo |
| 15 | Qué es un LMS white-label y cuándo lo necesitas | LMS white label / academia con tu marca | Guía | C | Explicador corto |

### 4. Noticias y contexto (se mueven rápido; sirven más en LinkedIn que en Google)

| # | Tema | Palabra clave | Estado del dato | Ángulo LinkedIn |
|---|---|---|---|---|
| 16 | Udemy bajó la parte del instructor en suscripciones de 25 % (2024) a 15 % (2026) | Udemy pago instructores 2026 | **Verificado** (Class Central, en `Escucha_Social_Competidores_2026-11-19.md`); la tasa de 2026 la repiten blogs | «Si tu curso vive en un marketplace, las reglas las pone otro» |
| 17 | Hotmart: el creador chileno calcula y declara el IVA en ventas domésticas desde abr-2025 | Hotmart IVA Chile | **Hipótesis:** llegó por resumen de búsqueda; abrir la página de soporte antes de publicar | Explicador |
| 18 | Ley 21.719 de datos personales: qué cambia para quien vende cursos | ley 21.719 cursos online / protección de datos Chile | Verificar la fecha de vigencia y el alcance en la fuente oficial (BCN) | «3 cosas que revisar en tu academia» |

### 5. Historias (construyen confianza; poca búsqueda, mucho LinkedIn)

| # | Tema | Tipo | Nota |
|---|---|---|---|
| 19 | Por qué fundamos Avantia: enseñar a ciegas | Historia | Base en `docs/presentaciones/v3/Planteamiento_Avantia.md` |
| 20 | Creador fundador: cómo armó su academia en 30 días | Historia | Requiere un creador real y su permiso. Con citas, sin inventar cifras |
| 21 | Lo que aprendimos de N entrevistas con creadores | Historia / opinión | Cuando estén sintetizadas en `Mercado_Segmento_Expertos_Entrevistas.md` |
| 22 | Construyendo en público: semana X del programa fundador | Historia | Serie corta para LinkedIn, sin artículo largo |

## Cadencia sugerida (hipótesis, ajustar según tiempo del equipo)

- **Blog:** 1 artículo cada 2 semanas. Orden: 6 (hecho), 12, 1, 7, 13, 2.
- **LinkedIn:** 2 o 3 posts por semana por fundador: 1 derivado del artículo, 1 historia o «construyendo en público» y 1 noticia o dato. Los posts personales suelen llegar a más gente que los de la página de la empresa (hipótesis común, no medida por nosotros).
- **Medir:** Search Console (impresiones y clics por palabra clave) y PostHog (visitas a `/blog` → clic en «Postula»). Revisar al mes.

## Post de LinkedIn del artículo de ejemplo

> El 6,5 %.
>
> Esa es la mediana de alumnos que terminan un curso online abierto, según un estudio de 39 MOOC (Jordan, 2014).
>
> En un curso pagado el número es mejor, pero el patrón se repite: muchos entran a la primera lección y pocos llegan al final.
>
> Lo que más ayuda, según la evidencia y lo que vemos en creadores:
>
> 1. Lecciones cortas, con un solo objetivo.
> 2. Un ritmo con fechas, no solo «a tu ritmo».
> 3. Tres o cuatro preguntas al cierre de cada lección (la práctica de recuperación es lo que más evidencia tiene).
> 4. Que se note que estás ahí.
> 5. Medir en qué lección se caen.
>
> Si haces solo uno esta semana: el 5. No puedes arreglar lo que no ves.
>
> Escribí el detalle, con las fuentes, en el blog de Avantia 👇
> [enlace en el primer comentario]
>
> ¿En qué lección se te caen más alumnos?

Notas: el enlace va en el primer comentario. Que LinkedIn reduzca el alcance de los posts con enlaces es una creencia común, no un dato verificado. La pregunta final invita a comentar.

## Fuentes de la revisión de resultados (15-dic-2026)

- [Tiendanube: cómo vender cursos online](https://www.tiendanube.com/blog/como-vender-cursos-online/)
- [Hotmart: cómo vender cursos online](https://hotmart.com/es/blog/como-vender-cursos-online)
- [Systeme.io: alternativa a Hotmart](https://systeme.io/es/hotmart-alternative) (fuente interesada)
- [Rework: tasas de finalización de cursos](https://resources.rework.com/es/libraries/edtech-growth/course-completion-rates)
