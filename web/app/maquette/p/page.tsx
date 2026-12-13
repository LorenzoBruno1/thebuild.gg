import { SearchForm } from "@/components/SearchForm";
import { Mark } from "@/components/Header";
import { homeData } from "../data";
import { FloatField } from "../FloatField";
import { Top } from "../parts";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;
// The first six are a real build's worth of finished items; the rest fill the space near and far.
const ITEMS = [3031, 3089, 3153, 3157, 3078, 3071, 6672, 3065, 3742, 6653, 3135, 3036, 3072, 3083, 3085, 3091, 3110, 3074, 3026, 3046, 3102, 3115, 3116, 3124, 3156, 3165];

/** Mock-up P, "Apesanteur": the name and the search in a field of items floating at different depths. */
export default async function MaquetteP() {
  const d = await homeData();
  const fr = d.lang === "fr";
  return (
    <div className="mq mq-p">
      <Top />
      <section className="q-stage p-stage">
        <FloatField items={ITEMS} />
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
