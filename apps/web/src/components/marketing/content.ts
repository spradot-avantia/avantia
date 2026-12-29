// Contenido de la landing.

export const THEMES = [
  { c: "#c2410c", name: "Escuela Ámbar", initial: "Á", course: "Fotografía de producto", m: ["Luz y encuadre", "Edición básica", "Fotos que venden"] },
  { c: "#0f766e", name: "Estudio Brújula", initial: "B", course: "Liderazgo para nuevos jefes", m: ["Tu primer equipo", "Conversaciones difíciles", "Delegar sin miedo"] },
  { c: "#0e7490", name: "Academia Mar", initial: "M", course: "Finanzas para independientes", m: ["Ordena tus ingresos", "Tu presupuesto mensual", "Impuestos sin sustos"] },
] as const;

export const DEMO_SWATCHES = [
  { c: "#0e7490", label: "Azul petróleo" },
  { c: "#c2410c", label: "Coral" },
  { c: "#0f766e", label: "Verde" },
  { c: "#9d174d", label: "Ciruela" },
  { c: "#334155", label: "Grafito" },
] as const;

export const STEPS_CREATOR = [
  { title: "Configura tu marca", desc: "Sube tu logo, elige tus colores y conecta tu dominio." },
  { title: "Sube tu curso", desc: "Carga tus contenidos y ordénalos como los enseñas." },
  { title: "Invita y cobra", desc: "Tus alumnos se inscriben y pagan dentro de tu academia." },
];

export const STEPS_STUDENT = [
  { title: "Recibe su correo", desc: "Con el nombre y la marca de tu academia." },
  { title: "Entra a tu dominio", desc: "Tus alumnos aprenden en tu dirección web." },
  { title: "Paga y accede", desc: "Sin salir de tu academia." },
];

export const FUTURE = [
  { icon: "bar", title: "Progreso y logros", text: "Que tus alumnos vean su avance y celebren cada módulo." },
  { icon: "dots", title: "Comunidad del curso", text: "Un espacio para que tus alumnos conversen y se apoyen." },
  { icon: "video", title: "Sesiones en vivo", text: "Seminarios y encuentros dentro de tu academia." },
  { icon: "award", title: "Certificaciones", text: "Certificados con tu marca para tus alumnos al completar un curso." },
  { icon: "trophy", title: "Gamificación", text: "Puntos, insignias y desafíos para que tus alumnos mantengan el ritmo." },
  { icon: "videoEdit", title: "Edición de videos asistida por IA", text: "Herramientas de IA que te ayudan a editar tus clases en video." },
  { icon: "chat", title: "Marketing digital", text: "Gestiona tus campañas y sigue su rendimiento en un solo lugar." },
] as const;

// FAQ de la landing V3 (reunión 2026-10-13).
export const FAQS: { q: string; a: string }[] = [
  { q: "¿Tiene costo participar?", a: "No. El programa es gratis y no pedimos tarjeta. Al terminar, decides si continúas con un plan, con un precio preferente durante los dos primeros meses." },
  { q: "¿Qué pasa cuando termina el programa?", a: "No se cobra nada automáticamente, porque no tenemos tu tarjeta. Te contactamos para conversar si quieres seguir con un plan a precio preferente." },
  { q: "¿Necesito conocimientos técnicos?", a: "La plataforma está diseñada para que no necesites conocimientos de programación. De todas formas te acompañamos en la configuración de tu academia, incluida la conexión de tu dominio si hace falta." },
  { q: "¿Cuánto cuestan los planes?", a: "Estamos definiendo los planes junto con el primer grupo. Como fundador, accedes a un precio preferente durante los dos primeros meses." },
  { q: "¿Cobran comisión por las ventas de mis cursos?", a: "No. No cobramos comisión por las ventas de tus cursos." },
  { q: "¿Con qué medios de pago pueden pagar mis alumnos?", a: "Tus alumnos pagan directamente en tu academia, a través de la pasarela de pago integrada de Mercado Pago." },
  { q: "¿Quién emite la boleta o factura a mis alumnos?", a: "Tu academia emite la boleta o factura directamente a sus alumnos. Próximamente Avantia te ayudará con el envío de la factura." },
  { q: "¿Mis contenidos y los datos de mis alumnos siguen siendo míos?", a: "Sí. Tus contenidos y los datos de tus alumnos siguen siendo tuyos. Nosotros nos encargamos de almacenarlos y protegerlos por ti." },
  { q: "¿Puedo usar mi propio dominio?", a: "Sí, puedes conectar tu propio dominio y te ayudamos con la configuración." },
  { q: "¿Qué pasa si no quedo en el primer grupo?", a: "Quedas en la lista de espera y te avisamos cuando abramos el siguiente." },
  { q: "¿Cómo postulo?", a: "Dejas tu nombre, tu correo y cuatro preguntas cortas sobre lo que enseñas y cuándo podrías publicar. Toma menos de dos minutos y no necesitas crear una cuenta. Te escribimos, y si te aceptamos, te invitamos a registrarte. También puedes agendar 20 minutos con nosotros." },
];

/** Datos de contacto y enlaces públicos de la landing. */
export const CONTACTO = "contacto@goavantia.com";

/**
 * Datos de la tarjeta /contacto (la abre el QR de eventos). Mientras un valor
 * sea null, su botón no se muestra: no inventar números ni enlaces.
 */
export const WHATSAPP: string | null = "56963438490"; // solo dígitos con código de país, ej. "56912345678"
export const LINKEDIN_URL: string | null = "https://www.linkedin.com/company/goavantia/"; // página de empresa en LinkedIn

/** Tarjetas personales de los fundadores (/javiera, /samuel), cada una con su QR. */
export interface PersonaContacto {
  slug: string;
  nombre: string;
  apellido: string;
  cargo: string;
  whatsapp: string; // solo dígitos con código de país
  agenda: string | null; // página de reservas; null = sin enlace de agenda
  foto?: string; // ruta en /public (cuadrada, ~384 px); sin foto se muestran las iniciales
}

export const PERSONAS = {
  javiera: {
    slug: "javiera",
    nombre: "Javiera",
    apellido: "Mena",
    cargo: "CEO",
    whatsapp: "56963438490",
    // Su Google Calendar: es la misma agenda de la landing.
    agenda: process.env.NEXT_PUBLIC_AGENDA_URL?.trim() || null,
    foto: "/equipo/javiera.jpg",
  },
  samuel: {
    slug: "samuel",
    nombre: "Samuel",
    apellido: "Prado",
    cargo: "CTO",
    whatsapp: "56992715488",
    agenda: "https://calendar.app.google/GpZYGi29qtgdJm84A",
    foto: "/equipo/samuel.jpg",
  },
} satisfies Record<string, PersonaContacto>;

/**
 * Página de reservas de Google Calendar ("Agenda de citas") para la reunión de
 * 20 minutos. Se configura en NEXT_PUBLIC_AGENDA_URL; sin ella, cae a un correo.
 */
export function agendaHref(): string {
  return process.env.NEXT_PUBLIC_AGENDA_URL?.trim() || `mailto:${CONTACTO}?subject=${encodeURIComponent("Agendar reunión de 20 minutos")}`;
}

// Cupos del programa fundador. Deben ser los números reales: se muestran en el hero,
// en la sección fundador y en la barra móvil (no inventar escasez; Ley 19.496 art. 28).
export const CUPOS_FUNDADOR_TOTAL: number = 5; // cupos del primer grupo
export const CUPOS_FUNDADOR: number = 1; // cupos que quedan disponibles

/** "4 cupos de 5", "1 cupo de 5" o "Cupos completos". */
export function textoCupos(): string {
  if (CUPOS_FUNDADOR <= 0) return "Cupos completos";
  return `${CUPOS_FUNDADOR} ${CUPOS_FUNDADOR === 1 ? "cupo" : "cupos"} de ${CUPOS_FUNDADOR_TOTAL}`;
}

/** Barra fija móvil: "4 cupos disponibles de 5", "1 cupo disponible de 5" o "Cupos completos". */
export function textoCuposDisponibles(): string {
  if (CUPOS_FUNDADOR <= 0) return "Cupos completos";
  return CUPOS_FUNDADOR === 1 ? `1 cupo disponible de ${CUPOS_FUNDADOR_TOTAL}` : `${CUPOS_FUNDADOR} cupos disponibles de ${CUPOS_FUNDADOR_TOTAL}`;
}

// Video demo de la plataforma en "Míralo funcionar" (YouTube). Para cambiarlo, pega
// aquí el id: lo que va después de "watch?v=" en el enlace.
export const VIDEO_DEMO = {
  id: "zUr9JNuhwiA",
  titulo: "Demo de Avantia: así se crea tu academia",
};