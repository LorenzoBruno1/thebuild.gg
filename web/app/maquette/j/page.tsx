import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SearchForm } from "@/components/SearchForm";
import { TierBadge } from "@/components/TierBadge";
import { homeData } from "../data";
import { MascotSearch } from "../MascotSearch";
import { Top } from "../parts";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Mock-up J, "Mascotte": the mascot watches the search from behind it; the tier list's top three sit below in large type. */
export default async function MaquetteJ() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const top = d.rows.slice(0, 3);
  const buffs = d.patch.filter((p) => p.kind === "buff").length, nerfs = d.patch.filter((p) => p.kind === "nerf").length;
  return (
    <div className="mq mq-j">
      <Top />
      <section className="mj-stage">
        <h1 className="mj-title rise" style={css({ "--i": 0 })}>{fr ? <>Le <span className="grad-text">build</span> parfait pour chaque situation.</> : <>The perfect <span className="grad-text">build</span> for every situation.</>}</h1>
        <div className="mj-wrap rise" style={css({ "--i": 1 })}>
          <MascotSearch items={[3031, 3089, 3153]}>
            <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
          </MascotSearch>
          <p className="mq-hint">{fr ? "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion." : "Enter your Riot ID during champion select, or look up a champion."}</p>
        </div>
        <div className="mj-strip rise" style={css({ "--i": 2 })}>
          <div className="mj-strip-head">
            <h2>Tier list <span>Patch {d.tierPatch} · {d.games} {fr ? "parties" : "games"}</span></h2>
            <Link href="/tier-list">{fr ? "Toute la tier list" : "Full tier list"} →</Link>
          </div>
          <ol>
            {top.map((r, n) => (
              <li key={`${r.id}-${r.role}`}>
                <Link href={`/build/${r.id}?role=${r.role}`}>
                  <span className="mj-n" aria-hidden>{n + 1}</span>
                  <Icon kind="champion" id={r.id} alt="" size={46} className="mj-face" />
                  <span className="mj-who"><b>{r.name}</b><i>{r.roleLabel}</i></span>
                  <TierBadge tier={r.tier} size={24} />
                  <em>{r.wrText}</em>
                </Link>
              </li>
            ))}
          </ol>
          <Link href="/patch" className="mj-patch"><b>Patch {d.patchNo}</b><span><i className="up" aria-hidden />{buffs} buffs</span><span><i className="down" aria-hidden />{nerfs} nerfs</span><u>{fr ? "Voir les notes" : "Read the notes"} →</u></Link>
        </div>
      </section>
    </div>
  );
}
