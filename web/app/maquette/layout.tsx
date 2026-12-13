import Link from "next/link";
import "./maquette.css";

export const metadata = { title: "Maquettes de la page d'accueil", robots: { index: false } };

/** First-screen mock-ups for the home page: three directions to compare, in the site's own look. Not linked from the site. */
export default function MaquetteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <nav className="mq-switch" aria-label="Maquettes">
        <span>Maquette</span>
        <Link href="/maquette/mascottes">Mascottes</Link>
        <Link href="/maquette/r">R · Adapté</Link>
        <Link href="/maquette/p">P · Apesanteur</Link>
        <Link href="/maquette/q">Q · Soie</Link>
        <Link href="/maquette/o">O · Orbe</Link>
        <Link href="/maquette/l">L · Draft</Link>
        <Link href="/maquette/m">M · Faille</Link>
        <Link href="/maquette/n">N · Podium</Link>
        <Link href="/maquette/g">G · Bento</Link>
        <Link href="/maquette/h">H · Classement</Link>
        <Link href="/maquette/e">E · Génération</Link>
        <Link href="/maquette/f">F · Vitrine</Link>
        <Link href="/maquette/d">D · Noyau</Link>
        <Link href="/maquette/a">A · Edit</Link>
        <Link href="/maquette/b">B · Orbite</Link>
        <Link href="/maquette/c">C · Cartes</Link>
        <Link href="/">Site actuel</Link>
      </nav>
    </>
  );
}
