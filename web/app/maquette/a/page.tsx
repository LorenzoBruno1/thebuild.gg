import { SearchForm } from "@/components/SearchForm";
import { homeData } from "../data";
import { HeroEdit } from "../HeroEdit";
import { Brandline, Top } from "../parts";
import { Spot } from "../Spot";

/** Mock-up A, "Edit": the patch's strongest champions cut one after the other behind a liquid glass search. */
export default async function MaquetteA() {
  const d = await homeData();
  const seen = new Set<string>();
  const picks = d.rows.filter((r) => !seen.has(r.id) && seen.add(r.id)).slice(0, 6);
  return (
    <div className="mq mq-a">
      <Top />
      <HeroEdit picks={picks}>
        <Brandline />
        <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
        <p className="mq-hint">Entre ton Riot ID pendant la sélection des champions, ou cherche un champion.</p>
      </HeroEdit>
    </div>
  );
}
