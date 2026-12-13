import type { Metadata } from "next";
import { BarB, GaugeB, TbMark, TrendT } from "@/components/LogoMarks";

// LOCAL DESIGN PAGE — not linked anywhere, not indexed.
export const metadata: Metadata = { title: "Logo lab", robots: { index: false, follow: false } };

const CONCEPTS = [
  {
    key: "D", name: "TB monogram", Mark: TbMark, pick: true,
    idea: "The Build en un signe : la barre du T coiffe une jambe commune, et les deux boucles du B sont deux barres de stats (la deuxième plus longue). On lit le monogramme d'abord, les statistiques ensuite.",
  },
  {
    key: "A", name: "Bar B", Mark: BarB,
    idea: "Le B devient un graphique : un axe vertical et deux barres horizontales. La version la plus minimale.",
  },
  {
    key: "B", name: "Trend T", Mark: TrendT,
    idea: "La barre du T monte de gauche à droite comme une courbe de tendance, vers un point doré : le meilleur choix.",
  },
  {
    key: "C", name: "Gauge b", Mark: GaugeB,
    idea: "La boucle du b est la jauge de win rate du site, partiellement remplie ; le petit trait à gauche est le t.",
  },
];

function Wordmark() {
  return (
    <span className="font-display text-2xl font-bold tracking-tight">
      the<span className="grad-text">build</span><span className="text-mute">.gg</span>
    </span>
  );
}

export default function LogoLab() {
  return (
    <main className="mx-auto max-w-[1240px] px-6 py-12">
      <h1 className="font-display text-4xl font-bold tracking-tight">Logo lab</h1>
      <p className="mt-2 text-mute">Quatre pistes pour thebuild.gg. La TB est intégrée dans le header et le favicon.</p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {CONCEPTS.map(({ key, name, Mark, idea, pick }) => (
          <section key={key} className={`flex flex-col gap-6 bg-night p-6 ring-1 ${pick ? "ring-accent/70" : "ring-line"}`}>
            <header className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-bold">{key} · {name}</h2>
              {pick && <span className="bg-accent px-2 py-0.5 text-xs font-bold text-night">Recommandé</span>}
            </header>

            <div className="grid place-items-center bg-deep py-10">
              <Mark id={`lab-${key}-xl`} className="size-40 drop-shadow-[0_0_28px_rgb(110_100_255/0.55)]" />
            </div>

            <div className="flex items-center gap-2.5 bg-deep/70 px-4 py-3">
              <Mark id={`lab-${key}-h`} className="size-8 drop-shadow-[0_0_10px_rgb(110_100_255/0.7)]" />
              <Wordmark />
            </div>

            <div className="flex items-end gap-5">
              {[64, 32, 20, 16].map((s) => (
                <div key={s} className="flex flex-col items-center gap-1.5">
                  <span style={{ width: s, height: s }} className="block"><Mark id={`lab-${key}-${s}`} className="size-full" /></span>
                  <span className="text-[10px] text-mute">{s}px</span>
                </div>
              ))}
              <div className="ml-auto grid size-16 place-items-center rounded-[14px] bg-[#f4f5ff]">
                <Mark id={`lab-${key}-light`} className="size-10" />
              </div>
            </div>

            <p className="text-sm leading-relaxed text-mute">{idea}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
