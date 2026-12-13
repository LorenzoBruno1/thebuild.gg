import { SearchForm } from "@/components/SearchForm";
import { Mark } from "@/components/Header";
import { homeData } from "../data";
import { Top } from "../parts";
import { Silk } from "../Silk";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Mock-up Q, "Soie": nothing but the name, the search and a sheet of green light folding slowly behind them. */
export default async function MaquetteQ() {
  const d = await homeData();
  const fr = d.lang === "fr";
  return (
    <div className="mq mq-q">
      <Top />
      <section className="q-stage">
        <Silk />
        <div className="q-fade" aria-hidden />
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
