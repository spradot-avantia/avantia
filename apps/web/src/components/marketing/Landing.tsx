// Landing pública de Avantia (Server Component). Diseño: mockup "programa fundador".
// Client Components solo donde hay estado: BrandStage y VideoDemo. Los CTA son
// enlaces a /postular (formulario sin cuenta; ADR 014) y /login.

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { BrandStage } from "./BrandStage";
import { VideoDemo } from "./VideoDemo";
import { AntesDespues } from "./AntesDespues";
import { LoQueViene } from "./LoQueViene";
import { AvisoCookies, PreferenciasCookies } from "./AvisoCookies";
import { LogoInicio } from "./LogoInicio";
import { ApplyButton, PostularCta, StickyBar, loginHref } from "./Ctas";
import { CONTACTO, CUPOS_FUNDADOR_TOTAL, FAQS, agendaHref, textoCupos } from "./content";
import "./landing.css";

function Logo({ mark, word }: { mark: number; word: number }) {
  return (
    <>
      <Image src="/brand/avantia-mark.png" alt="" width={581} height={364} style={{ height: mark, width: "auto" }} priority />
      <Image src="/brand/avantia-wordmark.png" alt="avantia" width={739} height={159} style={{ height: word, width: "auto" }} priority />
    </>
  );
}

function Trust({ size }: { size: number }) {
  const items = [
    { t: "Programa gratis" },
    { t: "Sin tarjeta" },
    { t: textoCupos(), destacado: true },
  ];
  return (
    <ul className="lp-trust" aria-label="Condiciones">
      {items.map(({ t, destacado }) => (
        <li key={t} className={destacado ? "lp-trust__dest" : undefined}><Icon name="check" size={size} />{t}</li>
      ))}
    </ul>
  );
}

function BulletList({ items, icon, color }: { items: ReactNode[]; icon: IconName; color: string }) {
  return (
    <ul>
      {items.map((t, i) => (
        <li key={i}><Icon name={icon} color={color} /><span>{t}</span></li>
      ))}
    </ul>
  );
}

/** Enlace a la página de reservas de Google Calendar (abre en otra pestaña). */
function AgendaLink({ children }: { children: ReactNode }) {
  const href = agendaHref();
  const externo = href.startsWith("http");
  return (
    <a className="av-link" href={href} {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children} <Icon name="arrow" size={16} />
    </a>
  );
}

export default function Landing() {
  return (
    <div className="av-scope lp">
      <header className="lp-top">
        <div className="lp-wrap lp-top__in">
          <LogoInicio><Logo mark={36} word={18} /></LogoInicio>
          <div className="lp-top__act">
            <Link className="lp-top__blog" href="/blog">Blog</Link>
            <a className="av-btn av-btn--secondary av-btn--sm" href={loginHref()}>Ingresar</a>
            <ApplyButton size="sm">Postular</ApplyButton>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero + CTA */}
        <section className="lp-hero" aria-labelledby="hero-title">
          <div className="lp-wrap lp-hero__grid">
            <div className="lp-hero__copy">
              <span className="av-overline">Para expertos que enseñan o quieren enseñar online</span>
              <h1 id="hero-title"><span>Tu academia online,</span> <span className="lp-hero__marca">con tu marca</span></h1>
              <p className="lp-sub">Sube tus cursos, recibe los pagos de tus alumnos y entrégales una experiencia con tu marca, a tu manera.</p>
              <PostularCta />
              <Trust size={20} />
              <AgendaLink>¿Prefieres conversar antes? Agenda 20 minutos</AgendaLink>
            </div>
            <BrandStage />
          </div>
        </section>

        {/* ¿Qué hace? */}
        <section className="lp-sec" id="que-hace" style={{ background: "var(--av-surface)" }}>
          <div className="lp-wrap">
            <div className="lp-head">
              <h2 className="av-h2">Deja de armar tu academia con piezas sueltas</h2>
            </div>
            <AntesDespues />
          </div>
        </section>

        {/* ¿Cómo funciona? */}
        <section className="lp-sec" id="como-funciona">
          <div className="lp-wrap">
            <div className="lp-head">
              <span className="av-overline">Míralo funcionar</span>
              <h2 className="av-h2">Así se ve tu academia</h2>
              <p className="av-lede">Mira en este video cómo se arma una academia en Avantia, de principio a fin.</p>
            </div>
            <VideoDemo />
          </div>
        </section>

        {/* Lo que viene (en exploración, sin fecha) */}
        <section className="lp-sec" id="lo-que-viene" style={{ background: "var(--av-surface)" }}>
          <div className="lp-wrap">
            <LoQueViene />
          </div>
        </section>

        {/* Programa fundador */}
        <section className="lp-sec lp-founder" id="fundador">
          <div className="lp-wrap">
            <div className="lp-head">
              <span className="av-overline">Programa fundador</span>
              <h2 className="av-h2">Lanza tu academia gratis, con acompañamiento de nuestro equipo</h2>
              <span className="lp-cupos">{textoCupos()} disponibles en el primer grupo</span>
              <p className="av-lede">Para expertos que tienen alumnos o un contenido listo para enseñar, y quieren lanzarlo con su propia marca. Buscamos a {CUPOS_FUNDADOR_TOTAL} Avantians para construir Avantia junto a ellos.</p>
            </div>
            <div className="lp-fgrid">
              <div className="lp-fbox">
                <h3>Lo que recibes</h3>
                <BulletList icon="check" color="var(--av-blue-600)" items={[
                  "Programa gratis, sin tarjeta de crédito.",
                  "Acompañamiento directo de nuestro equipo para configurar tu academia.",
                  "Precio preferente durante los dos meses siguientes al término del programa, si decides continuar con un plan.",
                ]} />
              </div>
              <div className="lp-fbox">
                <h3>Lo que te pedimos</h3>
                <BulletList icon="minus" color="var(--av-blue-600)" items={[
                  "Usar Avantia con tus contenidos reales.",
                  "Invitar a tus alumnos, si puedes.",
                  "Contarnos tu experiencia en dos conversaciones breves.",
                ]} />
              </div>
              <div className="lp-fbox lp-fbox--dest">
                <h3>Es para ti si</h3>
                <BulletList icon="check" color="#fff" items={[
                  "Tienes un curso, un programa o personas que ya quieren aprender contigo.",
                  "Puedes publicar tu primer curso en los próximos 30 días.",
                  "Puedes dedicarle unas 3 horas a la semana a armarlo.",
                ]} />
              </div>
            </div>
            <div className="lp-ffoot">
              <p>Si el grupo ya está completo, quedas en la lista de espera para el siguiente.</p>
              <div className="lp-fcta"><ApplyButton>Postula al programa fundador</ApplyButton></div>
            </div>
          </div>
          <div className="lp-onda" aria-hidden="true">
            <svg viewBox="0 0 1440 150" preserveAspectRatio="none">
              <defs>
                <linearGradient id="ondaA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" className="o1" /><stop offset=".7" className="o2" /><stop offset="1" className="o3" /></linearGradient>
                <linearGradient id="ondaB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" className="o2" /><stop offset=".55" className="o4" /><stop offset=".85" className="o5" /><stop offset="1" className="o6" /></linearGradient>
              </defs>
              <path d="M0 78 C 220 18, 470 8, 720 48 S 1190 104, 1440 34 L 1440 150 L 0 150 Z" fill="url(#ondaA)" opacity=".34" />
              <path d="M0 104 C 260 54, 540 58, 800 92 S 1240 122, 1440 70 L 1440 150 L 0 150 Z" fill="url(#ondaB)" opacity=".48" />
              <path d="M0 128 C 280 100, 560 98, 820 118 S 1260 140, 1440 108 L 1440 150 L 0 150 Z" style={{ fill: "var(--av-surface)" }} />
            </svg>
          </div>
        </section>

        {/* FAQ */}
        <section className="lp-sec" id="faq" style={{ background: "var(--av-surface)" }}>
          <div className="lp-wrap lp-faq-grid">
            <div className="lp-faq-title"><h2 className="av-h2">Preguntas frecuentes</h2></div>
            <div className="lp-faq">
              {FAQS.map((f) => (
                <details key={f.q}>
                  <summary>
                    {f.q}
                    <Icon name="plus" size={20} />
                    <Icon name="minus" size={20} />
                  </summary>
                  <p className="lp-ans">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Cierre */}
        <section className="lp-sec lp-final" id="final" aria-labelledby="final-title">
          <div className="lp-wrap">
            <h2 id="final-title">Tu conocimiento ya tiene alumnos, dale una academia con tu nombre</h2>
            <PostularCta />
            <Trust size={22} />
            <AgendaLink>¿Prefieres conversar antes? Agenda 20 minutos</AgendaLink>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <div className="lp-foot__marca">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 11 }}><Logo mark={32} word={16} /></span>
            <span>© Avantia</span>
          </div>
          {/* Primera fila: lo legal (cookies incluidas). Segunda: blog, agenda y contacto. */}
          <nav aria-label="Pie de página" className="lp-foot__nav">
            <div className="lp-foot__fila">
              <Link href="/terminos">Términos y condiciones</Link>
              <Link href="/privacidad">Política de privacidad</Link>
              <PreferenciasCookies />
            </div>
            <div className="lp-foot__fila">
              <Link href="/blog">Blog</Link>
              <AgendaLink>Agenda 20 minutos</AgendaLink>
              <span><a href={`mailto:${CONTACTO}`}>{CONTACTO}</a></span>
            </div>
          </nav>
        </div>
      </footer>

      <StickyBar />
      <AvisoCookies />
    </div>
  );
}