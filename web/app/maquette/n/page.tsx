import { SearchForm } from "@/components/SearchForm";
import type { TierRole } from "@/lib/tierlist";
import { PatchSection } from "../Below";
import { homeData } from "../data";
import { Top } from "../parts";
import { Podium } from "../Podium";
import type { Board } from "../RankBoard";
import { Spot } from "../Spot";

const ROLES: TierRole[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Mock-up N, "Podium": the headline and the search side by side, then the tier list's best as a podium of champion art. */
export default async function MaquetteN() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const boards: Board[] = [
    { id: "ALL", label: fr ? "Tous" : "All", rows: d.rows.slice(0, 7) },
    ...ROLES.map((role) => { const rows = d.rows.filter((r) => r.role === role).slice(0, 7); return { id: role, label: rows[0]?.roleLabel ?? role, rows }; }).filter((b) => b.rows.length >= 3),
  ];
  return (
    <div className="mq mq-n">
      <Top />
      <section className="pd-stage">
        <div className="rk-head">
          <div>
            <p className="rk-kicker rise" style={css({ "--i": 0 })}>Tier list · Patch {d.tierPatch} · {d.games} {fr ? "parties" : "games"}</p>
            <h1 className="rk-title rise" style={css({ "--i": 1 })}>{fr ? <>Le <span className="grad-text">build</span> parfait<br />pour chaque situation.</> : <>The perfect <span className="grad-text">build</span><br />for every situation.</>}</h1>
          </div>
          <div className="rk-search rise" style={css({ "--i": 2 })}>
            <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
            <p className="mq-hint">{fr ? "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion." : "Enter your Riot ID during champion select, or look up a champion."}</p>
          </div>
        </div>
        <Podium boards={boards} more={fr ? "Toute la tier list" : "Full tier list"} fr={fr} />
      </section>
      <PatchSection d={d} />
    </div>
  );
}
