import { SearchForm } from "@/components/SearchForm";
import { Mark } from "@/components/Header";
import { homeData } from "../data";
import { Top } from "../parts";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;
const RING = [3031, 3089, 3153, 3157, 3078, 3071];

/** Mock-up O, "Orbe": a large sphere of slow green light behind the name and the search, a build of six items circling it. */
export default async function MaquetteO() {
  const d = await homeData();
  const fr = d.lang === "fr";
  return (
    <div className="mq mq-o">
      <Top />
      <section className="q-stage ob-stage">
        <div className="ob-orb" aria-hidden>
          <span className="ob-halo" />
          <span className="ob-ball"><i /><i /><i /></span>
          <span className="ob-ring">
            {RING.map((id, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <span key={id} className="ob-seat" style={css({ "--k": k })}><span className="ob-item orb"><img src={`/items-hd/${id}.webp`} alt="" width={72} height={72} /></span></span>
            ))}
          </span>
        </div>
        <div className="q-center">
          <h1 className="q-word rise" style={css({ "--i": 0 })}><span aria-hidden className="q-mark"><Mark className="size-full" /></span><span>the<span className="grad-text">build</span></span></h1>
          <p className="q-slogan rise" style={css({ "--i": 1 })}>{fr ? "Le build parfait pour chaque situation" : "The perfect build for every situation"}</p>
          <div className="q-search rise" style={css({ "--i": 2 })}><Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot></div>
          <p className="mq-hint rise" style={css({ "--i": 3 })}>{fr ? "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion." : "Enter your Riot ID during champion select, or look up a champion."}</p>
        </div>
      </section>
    </div>
  );
}
