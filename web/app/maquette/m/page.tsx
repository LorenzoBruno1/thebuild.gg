import { SearchForm } from "@/components/SearchForm";
import type { TierRole } from "@/lib/tierlist";
import { PatchSection, TierSection } from "../Below";
import { homeData } from "../data";
import { Top } from "../parts";
import { RiftMap } from "../RiftMap";
import { Spot } from "../Spot";

const ROLES: TierRole[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Mock-up M, "Faille": the search on top, then the Rift with the best champion of each role standing on its lane. */
export default async function MaquetteM() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const picks = ROLES.flatMap((role) => { const r = d.rows.find((x) => x.role === role); return r ? [r] : []; });
  return (
    <div className="mq mq-m">
      <Top />
      <section className="rf-stage">
        <h1 className="rf-title rise" style={css({ "--i": 0 })}>{fr ? <>Le <span className="grad-text">build</span> parfait pour chaque situation.</> : <>The perfect <span className="grad-text">build</span> for every situation.</>}</h1>
        <div className="rf-search rise" style={css({ "--i": 1 })}><Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot></div>
        <p className="rf-cap rise" style={css({ "--i": 2 })}>{fr ? `Le meilleur champion de chaque rôle · Patch ${d.tierPatch} · ${d.games} parties` : `The best champion of each role · Patch ${d.tierPatch} · ${d.games} games`}</p>
        <div className="rf-wrap rise" style={css({ "--i": 2 })}><RiftMap picks={picks} /></div>
      </section>
      <TierSection d={d} />
      <PatchSection d={d} />
    </div>
  );
}
