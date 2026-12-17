import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogShell } from "@/components/marketing/BlogShell";
import { ApplyButton } from "@/components/marketing/Ctas";
import { BlogFoto } from "@/components/marketing/BlogFoto";
import { ARTICULOS, buscarArticulo, formatearFecha } from "@/lib/blog/articulos";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICULOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const a = buscarArticulo(slug);
  if (!a) return {};
  return {
    title: `${a.tituloSeo} | Avantia`,
    description: a.descripcion,
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.titulo,
      description: a.descripcion,
      publishedTime: a.fecha,
      locale: "es_CL",
      siteName: SITE_NAME,
      images: [{ url: a.portada.src, width: a.portada.ancho, height: a.portada.alto, alt: a.portada.alt }],
    },
    twitter: { card: "summary_large_image", images: [a.portada.src] },
  };
}

export default async function ArticuloPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const a = buscarArticulo(slug);
  if (!a) notFound();

  const url = `${SITE_URL}/blog/${a.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: a.titulo,
    description: a.descripcion,
    datePublished: a.fecha,
    dateModified: a.fecha,
    inLanguage: "es-CL",
    keywords: a.palabraClave,
    image: `${SITE_URL}${a.portada.src}`,
    mainEntityOfPage: url,
    url,
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <BlogShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="bl-art">
        <div className="bl-art__head">
          <Link className="bl-back" href="/blog">← Todos los artículos</Link>
          <p className="bl-meta">
            <span className="bl-cat">{a.categoria}</span>
            <time dateTime={a.fecha}>{formatearFecha(a.fecha)}</time>
            <span>{a.minutos} min de lectura</span>
          </p>
          <h1>{a.titulo}</h1>
        </div>

        <BlogFoto foto={a.portada} prioridad />

        <div className="bl-sum">
          <b>En resumen</b>
          <ul>{a.resumen.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>

        <div className="bl-body">{a.cuerpo}</div>

        <aside className="bl-cta" aria-label="Programa fundador">
          <p>Estamos abriendo Avantia con pocos creadores en el programa fundador: tu academia con tu marca, 30 días gratis y sin tarjeta.</p>
          <ApplyButton>Postula al programa fundador</ApplyButton>
        </aside>

        {a.fuentes.length > 0 && (
          <section className="bl-src" aria-labelledby="fuentes">
            <h2 id="fuentes">Fuentes</h2>
            <ol>
              {a.fuentes.map((f) => (
                <li key={f.url}>
                  {f.texto} <a href={f.url} target="_blank" rel="noopener noreferrer">{f.url}</a>
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>
    </BlogShell>
  );
}
