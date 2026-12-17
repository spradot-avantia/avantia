// Foto del blog con su crédito. Las fotos de stock viven en public/blog/ (descargadas,
// no enlazadas a terceros) y solo se usan con licencia libre verificada (p. ej. Unsplash License).

import Image from "next/image";

export interface Foto {
  src: string;
  alt: string;
  ancho: number;
  alto: number;
  autor: string;
  /** Página de la foto en el banco de imágenes. */
  fuenteUrl: string;
}

export function BlogFoto({ foto, prioridad = false, sizes = "(min-width: 820px) 72ch, 100vw" }: { foto: Foto; prioridad?: boolean; sizes?: string }) {
  return (
    <figure className="bl-foto">
      <Image src={foto.src} alt={foto.alt} width={foto.ancho} height={foto.alto} sizes={sizes} priority={prioridad} />
      <figcaption>
        Foto: <a href={foto.fuenteUrl} target="_blank" rel="noopener noreferrer">{foto.autor} en Unsplash</a>
      </figcaption>
    </figure>
  );
}
