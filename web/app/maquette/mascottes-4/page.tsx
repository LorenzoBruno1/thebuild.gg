import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Mascot, MASCOT_POSES, type MascotPose } from "@/components/Mascot";

export const metadata: Metadata = { title: "Mascotte, la collection", robots: { index: false } };

/** Every pose of the mascot we have so far, as the site will show it: large, and at the small sizes used in the interface. */
const NOTES: Record<MascotPose, { name: string; use: string }> = {
  base: { name: "Au repos", use: "Version jaune au pétale rose, sans serviette ni ventre vert : un autre poussin que les suivants." },
  troisQuarts: { name: "De trois quarts", use: "Le poussin jaune au pétale, tourné vers la gauche : pour regarder un contenu placé à sa gauche." },
  serviette: { name: "Au repos, serviette", use: "Même famille que « Il rit » et les bulles (orange, ventre vert) : la meilleure candidate pour la pose de tous les jours." },
  saute: { name: "Il saute de joie", use: "La grande bonne nouvelle : victoire, montée de rang, série de victoires." },
  brosse: { name: "À la brosse", use: "Il travaille : mise à jour des données, nouveau patch, page en chantier. La seule pose aux yeux ouverts." },
  rire: { name: "Il rit", use: "Une bonne nouvelle : victoire, bon score, recherche réussie." },
  bulle: { name: "Dans sa bulle", use: "L'attente : chargement d'un profil, d'une partie." },
  bulleRire: { name: "Il rit dans sa bulle", use: "L'attente qui se termine bien, ou une bulle plus joyeuse pour les chargements." },
  mousse: { name: "Bulle et mousse", use: "Style un peu différent des trois autres (plus duveteux) : à garder pour un usage à part, ou à refaire." },
};

export default function Mascottes4() {
  const sharp: MascotPose[] = ["serviette", "saute", "base", "troisQuarts"];
  const soft = (Object.keys(MASCOT_POSES) as MascotPose[]).filter((p) => !sharp.includes(p));
  return (
    <>
      <Header />
      <style>{`
        .mc-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 40px 28px; margin-top: 18px; }
        .mc-h { margin-top: 44px; font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-mute); }
        .mc-box { display: grid; place-items: center; height: 280px; border-radius: 28px; background: radial-gradient(60% 60% at 50% 55%, rgb(127 230 208 / 0.16), transparent), #101512; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07); }
        .mc-sizes { display: flex; align-items: end; gap: 16px; margin-top: 14px; }
      `}</style>
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-8 sm:px-6">
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">Mascotte, la collection</h1>
        <p className="mt-1 text-sm text-mute">Toutes les poses du poussin reçues jusqu'ici, nettoyées et animées. Sous chacune, les petites tailles utilisées dans le site.</p>
        {([["Les plus nettes", sharp], ["Plus douces, à remplacer si tu en refais", soft]] as const).map(([title, poses]) => (
          <section key={title}>
            <h2 className="mc-h">{title}</h2>
            <ul className="mc-list">
              {poses.map((pose) => (
            <li key={pose}>
              <div className="mc-box"><Mascot pose={pose} size={210} /></div>
              <h3 className="mt-4 text-xl font-bold">{NOTES[pose].name}</h3>
              <p className="mt-1 text-sm leading-relaxed text-mute">{NOTES[pose].use}</p>
              <div className="mc-sizes"><Mascot pose={pose} size={72} motion="none" decorative /><Mascot pose={pose} size={44} motion="none" decorative /><Mascot pose={pose} size={28} motion="none" decorative /></div>
            </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
