// Artículos del blog de Avantia (/blog). El contenido vive en el repo como JSX:
// sin CMS ni dependencias nuevas mientras sean pocos artículos. Ideas y palabras
// clave en Blog_Ideas_SEO_2026-12-15.md (Drive, carpeta Comercial).
// Regla: cada cifra lleva su fuente primaria en `fuentes`; lo no verificado se dice.

import type { ReactNode } from "react";
import { BlogFoto, type Foto } from "../../components/marketing/BlogFoto";

export type Categoria = "Guía" | "Noticia" | "Historia" | "Opinión";

export interface Articulo {
  slug: string;
  /** H1 de la página. */
  titulo: string;
  /** <title> para Google (≤ 60 caracteres, con la palabra clave al inicio). */
  tituloSeo: string;
  /** Meta description (≤ 160 caracteres). */
  descripcion: string;
  /** Palabra clave principal; las secundarias van en el documento de ideas. */
  palabraClave: string;
  categoria: Categoria;
  /** AAAA-MM-DD */
  fecha: string;
  minutos: number;
  /** Portada: arriba del artículo, en la tarjeta del índice y como og:image (1600×900). */
  portada: Foto;
  resumen: string[];
  cuerpo: ReactNode;
  fuentes: { texto: string; url: string }[];
}

const GARIEV = "Vitaly Gariev";

const alumnosNoTerminan: Articulo = {
  slug: "por-que-tus-alumnos-no-terminan-tu-curso-online",
  titulo: "Por qué tus alumnos no terminan tu curso online (y cinco cambios que ayudan)",
  tituloSeo: "Por qué tus alumnos no terminan tu curso online",
  descripcion:
    "La mayoría de los alumnos abandona un curso online antes del final. Qué dice la evidencia y cinco cambios concretos para que lleguen a la última lección.",
  palabraClave: "alumnos no terminan curso online",
  categoria: "Guía",
  fecha: "2026-12-15",
  minutos: 6,
  portada: {
    src: "/blog/alumnos-no-terminan-portada.jpg",
    alt: "Un hombre con lentes estudia frente a su notebook en el living de su casa, con un lápiz en la boca y un cuaderno abierto.",
    ancho: 1600,
    alto: 900,
    autor: GARIEV,
    fuenteUrl: "https://unsplash.com/photos/man-working-on-a-laptop-at-a-desk-l_pGKO3rVx4",
  },
  resumen: [
    "En cursos online abiertos y gratuitos, la mediana de alumnos que termina ronda el 6,5 %.",
    "Hay dos retenciones distintas: que el alumno no abandone y que recuerde lo que aprendió.",
    "Lecciones cortas, un ritmo con fechas, preguntas al cierre de cada lección, tu presencia y medir dónde se caen son cambios que puedes hacer esta semana.",
  ],
  cuerpo: (
    <>
      <p>
        Grabaste las clases, armaste los módulos, vendiste los primeros cupos. A las dos semanas revisas el avance y
        ves lo mismo que ve casi todo creador: muchos alumnos entraron a la primera lección y pocos siguieron. No es
        un problema solo tuyo. Es el problema más común de la educación online, y tiene arreglos concretos.
      </p>

      <h2 id="cuantos-terminan">¿Cuántos alumnos terminan un curso online?</h2>
      <p>
        El dato más citado viene de los cursos masivos y gratuitos (MOOC). Un estudio de Katy Jordan reunió 39 de
        ellos con datos públicos: la mediana de inscritos que terminó fue de <strong>6,5 %</strong>, con casos entre
        0,9 % y 36,1 %.
      </p>
      <p>
        Ojo con comparar ese número con tu curso. Un MOOC es gratis y cualquiera se inscribe por curiosidad; en un
        curso pagado el alumno ya invirtió plata y tiempo, y lo esperable es que termine más gente. Aun así, el patrón
        se repite: muchos se quedan en las primeras lecciones, cuando se acaba el entusiasmo del primer día.
      </p>

      <h2 id="dos-retenciones">Dos retenciones que conviene separar</h2>
      <p>Cuando hablamos de «retención» mezclamos dos cosas:</p>
      <ul>
        <li>
          <strong>Retención del alumno:</strong> que siga entrando y no abandone el curso.
        </li>
        <li>
          <strong>Retención del conocimiento:</strong> que recuerde y sepa aplicar lo que aprendió semanas después.
        </li>
      </ul>
      <p>
        Las dos importan para tu negocio. La primera decide si el alumno llega al final; la segunda, si obtiene el
        resultado que le prometiste y te recomienda. Algunos de los cambios que siguen ayudan a una, otros a ambas.
      </p>

      <h2 id="cinco-cambios">Cinco cambios que ayudan a que terminen</h2>

      <h3>1. Lecciones cortas, con un solo objetivo</h3>
      <p>
        Un video de 45 minutos pide una hora libre; uno de 8 minutos cabe en el metro. Divide cada clase larga en
        lecciones que respondan una sola pregunta y ponle a cada una un título que diga qué va a poder hacer el alumno
        al terminarla. Buena parte de tus alumnos va a ver el curso desde el celular: piensa en esa pantalla primero.
      </p>

      <h3>2. Un ritmo con fechas, no solo «a tu ritmo»</h3>
      <p>
        «Avanza cuando quieras» suena flexible, pero para muchos alumnos significa «después», y después nunca llega.
        Estudios que comparan ediciones de un mismo curso con fechas y sin fechas encuentran mejor tasa de aprobación y
        avance más rápido cuando hay un calendario. Los autores advierten que no se puede aislar del todo la causa, así
        que tómalo como una señal y no como una ley. Puedes probarlo de forma simple: abre el curso por grupos que
        empiezan juntos y sugiere un módulo por semana.
      </p>

      <h3>3. Preguntas al final de cada lección</h3>
      <p>
        Esta es la que más evidencia tiene. Hacer que el alumno <em>recupere</em> lo aprendido (responder preguntas,
        no releer) mejora lo que recuerda después. Un metaanálisis de 222 estudios en aulas reales, con más de 48.000
        estudiantes, encontró un efecto medio a favor de los quizzes. Tres o cuatro preguntas al cierre de cada lección
        bastan, y si vuelves a preguntar lo importante días después, mejor. Además le muestran al alumno que está
        avanzando.
      </p>

      <BlogFoto
        foto={{
          src: "/blog/alumnos-no-terminan-notas.jpg",
          alt: "Un hombre toma apuntes en un cuaderno junto a su notebook, en una mesa de su casa.",
          ancho: 1600,
          alto: 900,
          autor: GARIEV,
          fuenteUrl: "https://unsplash.com/photos/man-writing-in-notebook-at-desk-with-laptop-Jeg0c4gnpOM",
        }}
      />

      <h3>4. Que se note que estás ahí</h3>
      <p>
        Un curso grabado puede sentirse como una biblioteca vacía. Un mensaje tuyo al empezar cada módulo, una clase
        en vivo al mes para dudas o una respuesta a la tarea de cada alumno cambian esa sensación. No necesitas estar
        todo el día: necesitas que tu presencia sea predecible. Esto es experiencia de creadores más que un dato
        medido; pruébalo y mira qué pasa con tu propio curso.
      </p>

      <h3>5. Mide dónde se caen</h3>
      <p>
        Si no sabes en qué lección se detiene la mayoría, estás adivinando. Revisa cada semana cuál es la última lección
        que vio cada alumno. Si muchos se detienen en el mismo lugar, esa lección probablemente es muy larga, muy
        difícil o poco clara. Arreglar una sola lección puede valer más que grabar un módulo nuevo. Y a quien lleva una
        semana sin entrar, escríbele: un recordatorio a tiempo puede rescatar a alumnos que todavía tienen ganas.
      </p>

      <h2 id="por-donde-empezar">¿Por dónde empezar?</h2>
      <p>
        No hagas los cinco cambios a la vez. Empieza por medir (el punto 5) para saber dónde se caen tus alumnos, y
        después agrega preguntas al final de esas lecciones (el punto 3). Son los dos cambios con mejor relación entre
        esfuerzo y resultado.
      </p>
      <p>
        En Avantia estamos construyendo la plataforma alrededor de esta idea: vender el curso es la mitad del trabajo, y
        la otra mitad es que tus alumnos lo terminen. Si enseñas algo que sabes hacer y quieres probarlo con tu propia
        academia, conversemos.
      </p>
    </>
  ),
  fuentes: [
    {
      texto: "Jordan, K. (2014). Initial trends in enrolment and completion of massive open online courses. IRRODL 15(1).",
      url: "https://www.irrodl.org/index.php/irrodl/article/view/1651",
    },
    {
      texto:
        "Yang, C., Luo, L., Vadillo, M. A., Yu, R. y Shanks, D. R. (2021). Testing (quizzing) boosts classroom learning: A systematic and meta-analytic review. Psychological Bulletin 147(4).",
      url: "https://doi.org/10.1037/bul0000309",
    },
    {
      texto: "Erkki y Lemström (2023). Ediciones de cursos de programación con y sin calendario. Informatics in Education.",
      url: "https://www.infedu.vu.lt/journal/INFEDU/article/760",
    },
  ],
};

/** Más reciente primero. */
export const ARTICULOS: Articulo[] = [alumnosNoTerminan].sort((a, b) => b.fecha.localeCompare(a.fecha));

export function buscarArticulo(slug: string): Articulo | undefined {
  return ARTICULOS.find((a) => a.slug === slug);
}

/** «15 de diciembre de 2026», sin depender de la zona horaria del servidor. */
export function formatearFecha(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, d)),
  );
}
