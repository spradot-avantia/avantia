// Marco de las páginas del blog (/blog y /blog/[slug]): header y footer como LegalPage.

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ApplyButton } from "./Ctas";
import "./landing.css";
import "./blog.css";

export function BlogShell({ children }: { children: ReactNode }) {
  return (
    <div className="av-scope lp bl">
      <header className="lp-top">
        <div className="lp-wrap lp-top__in">
          <Link className="lp-logo" href="/landing" aria-label="avantia, ir al inicio">
            <Image src="/brand/avantia-mark.png" alt="" width={581} height={364} style={{ height: 32, width: "auto" }} priority />
            <Image src="/brand/avantia-wordmark.png" alt="avantia" width={739} height={159} style={{ height: 16, width: "auto" }} priority />
          </Link>
          <div className="lp-top__act">
            <Link className="bl-nav" href="/blog">Blog</Link>
            <ApplyButton size="sm">Postular</ApplyButton>
          </div>
        </div>
      </header>

      <main className="lp-wrap bl-main">{children}</main>

      <footer className="lp-foot bl-foot">
        <div className="lp-wrap">
          <span>© Avantia</span>
          <nav aria-label="Pie de página">
            <Link href="/landing">Inicio</Link>
            <Link href="/blog">Blog</Link>
            <Link href="/terminos">Términos y condiciones</Link>
            <Link href="/privacidad">Política de privacidad</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
