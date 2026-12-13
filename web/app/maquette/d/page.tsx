import { SearchForm } from "@/components/SearchForm";
import { itemText } from "@/lib/items";
import { homeData } from "../data";
import { HeroCore } from "../HeroCore";
import { Brandline, Top } from "../parts";
import { Spot } from "../Spot";

// Well-known finished items: one or two per class, so the orbit reads as "every build".
const ITEMS = [3157, 6672, 3089, 3153, 3031, 3075, 3065, 3071, 3078, 3190, 6653, 3742];

/** Mock-up D, "Noyau": a 3D glass sphere holding the mark, the giant wordmark behind it, the items in orbit. */
export default async function MaquetteD() {
  const d = await homeData();
  return (
    <div className="mq mq-d">
      <Top />
      <HeroCore items={ITEMS.map((id) => ({ id, name: itemText(id, d.lang)?.name ?? "" }))} fallback={<Brandline />}>
        <p className="mq-slogan h-slogan" aria-hidden>Le <em>build</em> parfait pour chaque situation</p>
        <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
        <p className="mq-hint">Entre ton Riot ID pendant la sélection des champions, ou cherche un champion.</p>
      </HeroCore>
    </div>
  );
}
