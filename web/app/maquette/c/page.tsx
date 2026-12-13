import { SearchForm } from "@/components/SearchForm";
import { homeData } from "../data";
import { HeroCards } from "../HeroCards";
import { Brandline, Top } from "../parts";
import { Spot } from "../Spot";

/** Mock-up C, "Cartes": a hand of holographic champion cards under a liquid glass search. */
export default async function MaquetteC() {
  const d = await homeData();
  const seen = new Set<string>();
  const picks = d.rows.filter((r) => !seen.has(r.id) && seen.add(r.id)).slice(0, 7);
  return (
    <div className="mq mq-c">
      <Top />
      <section className="k-stage">
        <div className="k-center">
          <Brandline />
          <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
          <p className="mq-hint">Entre ton Riot ID pendant la sélection des champions, ou cherche un champion.</p>
        </div>
        <HeroCards picks={picks} />
      </section>
    </div>
  );
}
