import { SearchForm } from "@/components/SearchForm";
import type { TierRole } from "@/lib/tierlist";
import { homeData } from "../data";
import { Guide } from "../Guide";
import { Top } from "../parts";
import { RankBoard, type Board } from "../RankBoard";
import { Spot } from "../Spot";

const ROLES: TierRole[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

/** Mock-up K, "Guide": the mascot on the left tells the site's news; the headline, the search and the top five on the right. */
export default async function MaquetteK() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const first = d.rows[0];
  const buffs = d.patch.filter((p) => p.kind === "buff"), nerfs = d.patch.filter((p) => p.kind === "nerf");
  const jungle = d.rows.find((r) => r.role === "JUNGLE");
  const lines = [
    first && { text: fr ? `${first.name} est n°1 de la tier list : ${first.wrText} de victoires.` : `${first.name} tops the tier list: ${first.wrText} win rate.`, href: `/build/${first.id}?role=${first.role}`, more: fr ? "Voir son build" : "See the build" },
    { text: fr ? `Patch ${d.patchNo} : ${buffs.length} champions buffés, ${nerfs.length} nerfés.` : `Patch ${d.patchNo}: ${buffs.length} champions buffed, ${nerfs.length} nerfed.`, href: "/patch", more: fr ? "Lire les notes" : "Read the notes" },
    jungle && { text: fr ? `Le meilleur jungler du moment : ${jungle.name}, ${jungle.wrText}.` : `Best jungler right now: ${jungle.name}, ${jungle.wrText}.`, href: `/build/${jungle.id}?role=JUNGLE`, more: fr ? "Voir son build" : "See the build" },
    { text: fr ? `${d.games} parties classées analysées sur ce patch.` : `${d.games} ranked games analysed this patch.`, href: "/tier-list", more: fr ? "Ouvrir la tier list" : "Open the tier list" },
  ].filter((l) => !!l);
  const boards: Board[] = [
    { id: "ALL", label: fr ? "Tous" : "All", rows: d.rows.slice(0, 5) },
    ...ROLES.map((role) => { const rows = d.rows.filter((r) => r.role === role).slice(0, 5); return { id: role, label: rows[0]?.roleLabel ?? role, rows }; }).filter((b) => b.rows.length > 0),
  ];
  return (
    <div className="mq mq-k">
      <Top />
      <section className="mk-stage">
        <div className="mk-left rise" style={{ "--i": 1 } as React.CSSProperties}><Guide lines={lines} /></div>
        <div className="mk-right">
          <h1 className="rk-title rise" style={{ "--i": 0 } as React.CSSProperties}>{fr ? <>Le <span className="grad-text">build</span> parfait<br />pour chaque situation.</> : <>The perfect <span className="grad-text">build</span><br />for every situation.</>}</h1>
          <div className="mk-search rise" style={{ "--i": 1 } as React.CSSProperties}>
            <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
            <p className="mq-hint">{fr ? "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion." : "Enter your Riot ID during champion select, or look up a champion."}</p>
          </div>
          <div className="rk-compact"><RankBoard boards={boards} more={fr ? "Toute la tier list" : "Full tier list"} /></div>
        </div>
      </section>
    </div>
  );
}
