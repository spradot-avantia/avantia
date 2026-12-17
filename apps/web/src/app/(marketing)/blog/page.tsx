import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BlogShell } from "@/components/marketing/BlogShell";
import { ARTICULOS, formatearFecha } from "@/lib/blog/articulos";

export const metadata: Metadata = {
  title: "Blog | Avantia",
  description: "Guías, noticias e historias para expertos que enseñan online: cómo vender tus cursos y lograr que tus alumnos los terminen.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <BlogShell>
      <div className="bl-head">
        <p className="av-overline">Blog</p>
        <h1>Enseñar online, sin perder a tus alumnos en el camino</h1>
        <p>Guías, noticias e historias para expertos que venden cursos con su propia marca.</p>
      </div>
      <ul className="bl-list">
        {ARTICULOS.map((a) => (
          <li key={a.slug}>
            <Link className="bl-card" href={`/blog/${a.slug}`}>
              <Image className="bl-card__img" src={a.portada.src} alt="" width={a.portada.ancho} height={a.portada.alto} sizes="(min-width: 820px) 50vw, 100vw" />
              <p className="bl-meta">
                <span className="bl-cat">{a.categoria}</span>
                <time dateTime={a.fecha}>{formatearFecha(a.fecha)}</time>
                <span>{a.minutos} min de lectura</span>
              </p>
              <h2>{a.titulo}</h2>
              <p>{a.descripcion}</p>
            </Link>
          </li>
        ))}
      </ul>
    </BlogShell>
  );
}
