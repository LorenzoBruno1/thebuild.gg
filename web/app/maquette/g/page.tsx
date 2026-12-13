import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SearchForm } from "@/components/SearchForm";
import { TierBadge } from "@/components/TierBadge";
import { allChampions } from "@/lib/dd";
import { tierlist, type TierRole } from "@/lib/tierlist";
import { homeData } from "../data";
import { Count } from "../Count";
import { Top } from "../parts";
import { Spot } from "../Spot";

const ROLES: TierRole[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Mock-up G, "Bento": the search on top, then the site's real numbers as a grid of glass tiles, all on the first screen. */
export default async function MaquetteG() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const top = d.rows.slice(0, 7);
  const lo = Math.min(...top.map((r) => r.wr)), hi = Math.max(...top.map((r) => r.wr));
  const best = ROLES.flatMap((role) => { const r = d.rows.find((x) => x.role === role); return r ? [r] : []; });
  const groups = [
    { kind: "buff", label: fr ? "Buffs" : "Buffs", list: d.patch.filter((p) => p.kind === "buff") },
    { kind: "nerf", label: fr ? "Nerfs" : "Nerfs", list: d.patch.filter((p) => p.kind === "nerf") },
    { kind: "adjust", label: fr ? "Ajustés" : "Adjusted", list: d.patch.filter((p) => p.kind === "adjust") },
  ].filter((g) => g.list.length > 0);
  return (
    <div className="mq mq-g">
      <Top />
      <section className="bn-stage">
        <h1 className="bn-title rise" style={css({ "--i": 0 })}>{fr ? <>Le <span className="grad-text">build</span> parfait pour chaque situation.</> : <>The perfect <span className="grad-text">build</span> for every situation.</>}</h1>
        <div className="bn-search rise" style={css({ "--i": 1 })}><Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot></div>

        <div className="bn-grid">
          <Spot className="bn-tile bn-tier rise">
            <header><h2>Tier list</h2><span>Patch {d.tierPatch}</span></header>
            <ol>
              {top.map((r, n) => (
                <li key={`${r.id}-${r.role}`} style={css({ "--n": n })}>
                  <Link href={`/build/${r.id}?role=${r.role}`}>
                    <span className="bn-n">{n + 1}</span>
                    <Icon kind="champion" id={r.id} alt="" size={36} className="bn-face" />
                    <span className="bn-who"><b>{r.name}</b><i>{r.roleLabel}</i></span>
                    <TierBadge tier={r.tier} size={26} />
                    <span className="bn-wr"><em>{r.wrText}</em><span className="bn-bar"><span style={css({ "--w": `${38 + 62 * ((r.wr - lo) / (hi - lo || 1))}%` })} /></span></span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link href="/tier-list" className="bn-more">{fr ? "Toute la tier list" : "Full tier list"} →</Link>
          </Spot>

          <Spot className="bn-tile bn-patch rise">
            <header><h2>Patch {d.patchNo}</h2><span>{d.patchDate}</span></header>
            <div className="bn-groups">
              {groups.map((g) => (
                <div key={g.kind} className={`bn-group is-${g.kind}`}>
                  <p><i aria-hidden />{g.label}<b>{g.list.length}</b></p>
                  <div>
                    {g.list.slice(0, 7).map((p) => (
                      <Link key={p.id} href={`/patch#c-${p.id}`} title={p.name}><Icon kind="champion" id={p.id} alt={p.name} size={34} className="bn-face" tip /></Link>
                    ))}
                    {g.list.length > 7 && <span className="bn-plus">+{g.list.length - 7}</span>}
                  </div>
                </div>
              ))}
            </div>
            <Link href="/patch" className="bn-more">{fr ? "Toutes les notes du patch" : "Full patch notes"} →</Link>
          </Spot>

          <Spot className="bn-tile bn-count rise">
            <p className="bn-big"><Count to={tierlist.games} fr={fr} /></p>
            <p className="bn-cap">{fr ? "parties classées analysées sur ce patch" : "ranked games analysed this patch"}</p>
            <dl>
              <div><dt>{allChampions().length}</dt><dd>{fr ? "champions" : "champions"}</dd></div>
              <div><dt>5</dt><dd>{fr ? "rôles" : "roles"}</dd></div>
            </dl>
          </Spot>

          <Spot className="bn-tile bn-roles rise">
            <header><h2>{fr ? "Le meilleur de chaque rôle" : "Best of each role"}</h2><span>{fr ? "taux de victoire" : "win rate"}</span></header>
            <ul>
              {best.map((r, n) => (
                <li key={r.role} style={css({ "--n": n })}>
                  <Link href={`/build/${r.id}?role=${r.role}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="bn-role"><img src={`/dd/position/${r.role}.svg`} alt="" width={14} height={14} />{r.roleLabel}</span>
                    <Icon kind="champion" id={r.id} alt="" size={56} className="bn-face bn-face-lg" />
                    <b>{r.name}</b>
                    <em>{r.wrText}</em>
                  </Link>
                </li>
              ))}
            </ul>
          </Spot>
        </div>
      </section>
    </div>
  );
}
