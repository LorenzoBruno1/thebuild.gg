import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";
import { allChampions } from "@/lib/dd";
import { itemText } from "@/lib/items";
import { homeData } from "../data";
import { Top } from "../parts";
import { Spot } from "../Spot";

// Finished items, seven columns of eight.
const WALL = [
  3031, 3089, 3153, 3157, 3078, 3071, 3065, 3742, 6672, 6653, 3135, 3036, 3072, 3074, 3083, 3084,
  3085, 3087, 3091, 3094, 3095, 3100, 3102, 3110, 3115, 3116, 3118, 3124, 3137, 3139, 3142, 3143,
  3146, 3152, 3156, 3161, 3165, 3179, 3181, 3508, 3748, 3814, 4401, 4628, 4629, 4633, 4645, 4646,
  6333, 6609, 6610, 6621, 6631, 6655, 6657, 6662,
];
const COLS = 7, PER = 8;

/** Mock-up F, "Vitrine": the headline and the search on the left, a tilted wall of the shop's items sliding by on the right. */
export default async function MaquetteF() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const cols = Array.from({ length: COLS }, (_, c) => WALL.slice(c * PER, c * PER + PER).map((id) => ({ id, name: itemText(id, d.lang)?.name ?? "" })));
  const stats = [
    [d.games, fr ? "parties analysées" : "games analysed"],
    [String(allChampions().length), fr ? "champions" : "champions"],
    [d.patchNo, fr ? "patch en cours" : "current patch"],
  ];
  return (
    <div className="mq mq-f">
      <Top />
      <section className="s-stage">
        <div className="s-scene" aria-hidden>
          <div className="s-wall">
            {cols.map((col, c) => (
              <div key={c} className="s-col" style={{ "--c": c } as React.CSSProperties}>
                <div className="s-run">
                  {[...col, ...col].map((it, k) => (
                    <Link key={k} href={`/item/${it.id}`} className="s-orb orb" title={it.name} tabIndex={-1}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/items-hd/${it.id}.webp`} alt="" width={112} height={112} />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="s-copy">
          <p className="g-badge rise" style={{ "--i": 0 } as React.CSSProperties}><i aria-hidden />{fr ? "Mis à jour pour le patch" : "Updated for patch"} {d.patchNo}</p>
          <h1 className="s-title rise" style={{ "--i": 1 } as React.CSSProperties}>
            {fr ? <>Le <span className="grad-text">build</span> parfait pour chaque situation.</> : <>The perfect <span className="grad-text">build</span> for every situation.</>}
          </h1>
          <p className="s-lede rise" style={{ "--i": 2 } as React.CSSProperties}>
            {fr ? "Entre ton Riot ID pendant la sélection des champions : on lit les deux équipes et on te donne les objets qui gagnent contre celle d'en face." : "Enter your Riot ID during champion select: we read both teams and give you the items that win against theirs."}
          </p>
          <div className="s-search rise" style={{ "--i": 3 } as React.CSSProperties}>
            <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
          </div>
          <dl className="s-stats rise" style={{ "--i": 4 } as React.CSSProperties}>
            {stats.map(([n, l]) => <div key={l}><dt>{n}</dt><dd>{l}</dd></div>)}
          </dl>
        </div>
      </section>
    </div>
  );
}
