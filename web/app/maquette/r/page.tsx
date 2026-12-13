import { SearchForm } from "@/components/SearchForm";
import { Mark } from "@/components/Header";
import { AdaptDock } from "../AdaptDock";
import { drafts, homeData } from "../data";
import { Top } from "../parts";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;
// The field: item, x %, y %, size px, blur px, opacity. Still blurs and a slow drift on the compositor only, so it stays light.
const FIELD: [id: number, x: number, y: number, s: number, b: number, o: number][] = [
  [3031, 19, 30, 112, 0, 1], [3089, 81, 27, 118, 0, 1], [3153, 11, 58, 96, 0, 1], [3157, 89, 55, 104, 0, 1],
  [6672, 4, 20, 250, 16, 0.8], [3065, 97, 74, 280, 18, 0.8], [3742, 96, 14, 170, 9, 0.85], [6653, 3, 84, 180, 10, 0.8],
  [3135, 34, 14, 54, 3, 0.55], [3036, 66, 12, 48, 4, 0.5], [3072, 26, 47, 40, 4, 0.45], [3083, 76, 44, 44, 4, 0.5],
  [3085, 57, 6, 58, 2.5, 0.6], [3091, 43, 5, 36, 4, 0.42], [3110, 28, 70, 50, 3, 0.5], [3074, 73, 68, 46, 3.5, 0.5],
];

/** Mock-up R, "Adapté": Apesanteur's field of items, lighter, with Edit's dock at the foot: a champion's build re-forming for each enemy team. */
export default async function MaquetteR() {
  const [d, draft] = await Promise.all([homeData(), drafts()]);
  const fr = d.lang === "fr";
  return (
    <div className="mq mq-r">
      <Top />
      <section className="q-stage r-stage">
        <div className="r-field" aria-hidden>
          {FIELD.map(([id, x, y, s, b, o], i) => (
            <span key={id} className="r-spot" style={css({ left: `${x}%`, top: `${y}%`, "--s": `${s}px`, "--o": o, "--i": i, "--d": `${7 + (i % 5) * 1.3}s`, "--dx": `${(i % 2 ? 1 : -1) * (8 + (s / 12))}px`, "--dy": `${(i % 3 ? -1 : 1) * (10 + s / 14)}px` })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="r-orb orb" style={b ? { filter: `blur(${b}px)` } : undefined}><img src={`/items-hd/${id}.webp`} alt="" width={256} height={256} /></span>
            </span>
          ))}
        </div>
        <div className="q-center">
          <h1 className="q-word rise" style={css({ "--i": 0 })}><span aria-hidden className="q-mark"><Mark className="size-full" /></span><span>the<span className="grad-text">build</span></span></h1>
          <p className="q-slogan rise" style={css({ "--i": 1 })}>{fr ? "Le build parfait pour chaque situation" : "The perfect build for every situation"}</p>
          <div className="q-search rise" style={css({ "--i": 2 })}><Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot></div>
        </div>
        <AdaptDock draft={draft} fr={fr} />
      </section>
    </div>
  );
}
