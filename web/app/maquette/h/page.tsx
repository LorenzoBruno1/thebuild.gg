import { SearchForm } from "@/components/SearchForm";
import type { TierRole } from "@/lib/tierlist";
import { homeData } from "../data";
import { Top } from "../parts";
import { RankBoard, type Board } from "../RankBoard";
import { Spot } from "../Spot";

const ROLES: TierRole[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

/** Mock-up H, "Classement": the headline and the search side by side, then the tier list's top five in very large type. */
export default async function MaquetteH() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const boards: Board[] = [
    { id: "ALL", label: fr ? "Tous" : "All", rows: d.rows.slice(0, 5) },
    ...ROLES.map((role) => { const rows = d.rows.filter((r) => r.role === role).slice(0, 5); return { id: role, label: rows[0]?.roleLabel ?? role, rows }; }).filter((b) => b.rows.length > 0),
  ];
  return (
    <div className="mq mq-h">
      <Top />
      <section className="rk-stage">
        <div className="rk-head">
          <div>
            <p className="rk-kicker rise" style={{ "--i": 0 } as React.CSSProperties}>Tier list · Patch {d.tierPatch} · {d.games} {fr ? "parties" : "games"}</p>
            <h1 className="rk-title rise" style={{ "--i": 1 } as React.CSSProperties}>{fr ? <>Le <span className="grad-text">build</span> parfait<br />pour chaque situation.</> : <>The perfect <span className="grad-text">build</span><br />for every situation.</>}</h1>
          </div>
          <div className="rk-search rise" style={{ "--i": 2 } as React.CSSProperties}>
            <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
            <p className="mq-hint">{fr ? "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion." : "Enter your Riot ID during champion select, or look up a champion."}</p>
          </div>
        </div>
        <RankBoard boards={boards} more={fr ? "Toute la tier list" : "Full tier list"} />
      </section>
    </div>
  );
}
