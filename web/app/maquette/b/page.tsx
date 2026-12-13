import { SearchForm } from "@/components/SearchForm";
import { itemText } from "@/lib/items";
import { homeData } from "../data";
import { HeroOrbit } from "../HeroOrbit";
import { Brandline, Top } from "../parts";
import { Spot } from "../Spot";

// Well-known finished items: one or two per class, so the ring reads as "every build".
const ITEMS = [3157, 6672, 3089, 3153, 3031, 3075, 3065, 3071, 3078, 3190, 6653, 3742];

/** Mock-up B, "Orbite": the shop's items orbit a liquid glass search. */
export default async function MaquetteB() {
  const d = await homeData();
  return (
    <div className="mq mq-b">
      <Top />
      <HeroOrbit items={ITEMS.map((id) => ({ id, name: itemText(id, d.lang)?.name ?? "" }))}>
        <Brandline />
        <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
        <p className="mq-hint">Entre ton Riot ID pendant la sélection des champions, ou cherche un champion.</p>
      </HeroOrbit>
    </div>
  );
}
