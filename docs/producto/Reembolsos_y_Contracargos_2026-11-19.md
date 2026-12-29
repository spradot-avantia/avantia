# Reembolsos y contracargos: qué hace el mercado y qué proponemos

- **Fecha:** 2026-11-19
- **Contexto:** B-22. El pago con Checkout Pro funciona en dev (ADR 046), pero si después de aprobado el pago se **devuelve** (`refunded`) o el alumno lo **desconoce ante su banco** (`charged_back`), la inscripción sigue `activa`. Q18 (Requerimientos_MVP) dice hoy: «manual por el creador en Mercado Pago; Avantia no interviene en el MVP».
- **Estado:** investigación y propuesta. La decisión de producto es de Samuel; la parte legal requiere revisión (B-19).

## 1. Qué hacen las plataformas

| Plataforma | Plazo de reembolso | ¿Se pierde el acceso? | Evidencia |
|---|---|---|---|
| Hotmart | Garantía que fija el productor: 7, 15, 21 o 30 días. La pide el comprador dentro de ese plazo | Documentado solo para combos («perderás el acceso a todos los productos del combo»). Para un curso individual no encontré regla oficial | **Verificado** en la ayuda oficial ([solicitar reembolso](https://help.hotmart.com/es/article/-como-solicitar-el-reembolso-de-mi-compra-/360061973392), [blog](https://hotmart.com/es/blog/hotmart-reembolso)) |
| Udemy | 30 días, con controles de abuso (tasa de reembolsos, avance en el curso, pedidos repetidos) | No es claro: hay respuestas contradictorias en la comunidad | Plazo y abuso **verificados** ([soporte](https://support.udemy.com/hc/en-us/sections/206457407-Refunds), [blog para instructores](https://teach.udemy.com/?p=20243)); acceso **no verificado** ([foro](https://community.udemy.com/en/discussion/160324/refund-abuse-and-student-access-issue)) |
| Teachable | Lo decide la escuela | **No** se revoca solo ante un contracargo: «tu estudiante aún tiene (o tuvo) acceso». Avisa al dueño por correo | **Verificado** ([contracargos](https://support.teachable.com/en/articles/11682559-chargebacks), [blog](https://www.teachable.com/blog/teachable-payments-chargeback-and-risk-detection)) |
| Thinkific | Lo decide la escuela | Al reembolsar, casilla para **quitar el acceso** a los productos de ese pago (opción manual) | Fuente secundaria ([guía](https://www.joinchargeback.com/refunds/how-to-get-a-thinkific-refund)): **por confirmar** en la ayuda oficial |
| Kajabi | Lo decide la escuela | Sin revocación nativa encontrada; hay plantillas de Zapier para hacerlo | Fuente única ([Zapier](https://zapier.com/templates/details/6454b000287d2de3308cad1d2617de76891dcbf0dc3df263c0a9c11fbb1ecbc3)) |

**Patrón:** el plazo lo define quien vende y la pérdida del acceso es una **decisión del creador al reembolsar**, no un efecto automático del contracargo. Las plataformas grandes ponen límites al abuso (consumo del curso, reembolsos repetidos).

## 2. Chile (Ley 19.496)

- **Derecho a retracto:** 10 días desde la contratación del servicio en compras a distancia; si el proveedor no cumple con informar, se extiende a 90 días ([SERNAC](https://www.sernac.cl/portal/618/w3-propertyvalue-20982.html), [Ley 19.496](https://www.bcn.cl/leychile/navegar?idLey=19496)). **Verificado.**
- **Exclusión:** el proveedor puede excluir el retracto si lo **informa expresamente y antes del pago**. El Decreto 52 de 2024 ([Diario Oficial, 27-ago-2024](https://www.diariooficial.interior.gob.cl/publicaciones/2024/08/27/43935/01/2535265.pdf)) regula la forma: junto al precio y destacada. Fuentes secundarias dicen que incluye el contenido digital consumido en línea y los servicios ya comenzados ([Reclamos Chile](https://reclamoschile.com/ejercer-derecho-retracto-compras/), [Klevo](https://klevo.cl/blog/que-debe-informar-tienda-online-chile-ley/)). **Hipótesis: confirmar el texto literal del decreto con abogado (B-19).**
- Consecuencia: si una academia **no** informa una exclusión, el alumno podría tener 10 días para retractarse aunque ya haya visto parte del curso.

## 3. Mercado Pago (técnico)

- Los cambios de estado del pago llegan como `payment` (`payment.updated`); hay que volver a consultar el pago. Estados: `refunded` (total), `charged_back`, `cancelled`; el reembolso parcial deja `approved` con `status_detail = partially_refunded` ([estados](https://www.mercadopago.com/developers/en/docs/woocommerce/payment-status), [webhooks](https://www.mercadopago.com/developers/es/docs/your-integrations/notifications/webhooks)).
- Los contracargos tienen además el tópico `chargebacks` ([notificaciones de contracargos](https://www.mercadopago.com.mx/developers/es/docs/automatic-payments-orders/chargebacks/notifications.md)).
- Hoy `acreditarPago` ignora todo lo que no sea `approved`: el webhook de un reembolso responde 200 y no cambia nada.

## 4. Propuesta

1. **Registrar siempre** el cambio: al llegar un `refunded`/`charged_back`/`cancelled` de un pago ya registrado, marcarlo en `pagos` (estado y fecha) y avisar al creador en la actividad del Inicio («reembolso» / «contracargo»). Sin esto el creador no se entera desde Avantia.
2. **Reembolso total → se quita el acceso** (inscripción `cancelada`, con `activada_por` intacto para auditoría). El reembolso lo ejecuta el creador en Mercado Pago, así que el acceso sigue al dinero, igual que la casilla de Thinkific. Reembolso parcial: el acceso se mantiene.
3. **Contracargo → avisar, no quitar solo**: el creador decide (puede disputarlo en Mercado Pago). Coincide con Teachable y evita cortar el acceso por una disputa que se puede ganar.
4. **Política visible antes de pagar:** en la ficha, junto al precio, el texto de retracto de la academia (por defecto: el retracto legal de 10 días). La exclusión para contenido digital solo si el abogado la confirma (B-19).
5. **Fuera del MVP:** reembolso desde el panel de Avantia (API de refunds), garantía configurable por academia y controles de abuso.

**Hipótesis por validar con creadores:** que prefieran que el reembolso quite el acceso de forma automática (y no a mano) y que el plazo legal de 10 días no los asuste. Preguntarlo en las entrevistas de la Guía A.

Cambios técnicos si se aprueba: migración con `pagos.estado` (`aprobado`/`reembolsado`/`contracargo`) y `pagos.estado_at`, rama nueva en `acreditarPago` para pagos ya registrados, eventos `pago_reembolsado`/`pago_contracargo` y su texto en la actividad. Requiere actualizar Q18.
