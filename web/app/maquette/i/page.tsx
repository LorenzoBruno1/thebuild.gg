import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SearchForm } from "@/components/SearchForm";
import { TierBadge } from "@/components/TierBadge";
import { Mark } from "@/components/Header";
import { homeData, type Row } from "../data";
import { Top } from "../parts";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/**
 * Mock-up I, "Bandes": the tier list and the patch run across the whole screen as slanted bands of very large type,
 * and the search sits on them as a slab of liquid glass that blurs whatever passes behind.
 */
export default async function MaquetteI() {
  const d = await homeData();
  const fr = d.lang === "fr";
  const tier = (rows: Row[]) => rows.map((r) => (
    <Link key={`${r.id}-${r.role}`} href={`/build/${r.id}?role=${r.role}`} className="tk-it">
      <Icon kind="champion" id={r.id} alt="" size={72} className="tk-face" />
      <b>{r.name}</b><TierBadge tier={r.tier} size={36} /><em>{r.wrText}</em>
    </Link>
  ));
  const sPlus = d.rows.filter((r) => r.tier === "S+").slice(0, 10), s = d.rows.filter((r) => r.tier === "S").slice(0, 10);
  const notes = d.patch.filter((p) => p.kind !== "adjust").map((p) => (
    <Link key={p.id} href={`/patch#c-${p.id}`} className={`tk-it is-${p.kind}`}>
      <Icon kind="champion" id={p.id} alt="" size={72} className="tk-face" />
      <b>{p.name}</b><i aria-hidden /><em>{p.kind === "buff" ? "Buff" : "Nerf"} {p.keys}</em>
    </Link>
  ));
  const bands = [
    { label: `Tier S+ · Patch ${d.tierPatch}`, items: tier(sPlus), outline: false },
    { label: `Patch ${d.patchNo}`, items: notes, outline: true },
    { label: `Tier S · Patch ${d.tierPatch}`, items: tier(s), outline: false },
    { label: `Patch ${d.patchNo}`, items: [...notes].reverse(), outline: true },
  ];
  return (
    <div className="mq mq-i">
      <Top />
      <section className="tk-stage">
        <div className="tk-bands">
          {bands.map((b, k) => (
            <div key={k} className={`tk-band${b.outline ? " is-outline" : ""}`} style={css({ "--k": k })}>
              <div className="tk-run">
                {[0, 1].map((copy) => (
                  <div key={copy} className="tk-set" aria-hidden={copy === 1}>
                    <span className="tk-label">{b.label}</span>
                    {b.items}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Spot className="tk-slab rise">
          <h1 className="tk-word"><span aria-hidden className="tk-mark"><Mark className="size-full" /></span><span>the<span className="grad-text">build</span></span></h1>
          <p className="tk-slogan">{fr ? <>Le <em>build</em> parfait pour chaque situation</> : <>The perfect <em>build</em> for every situation</>}</p>
          <div className="mq-search"><SearchForm variant="hero" morph={false} /></div>
          <p className="mq-hint">{fr ? "Entre ton Riot ID pendant la sélection des champions, ou cherche un champion." : "Enter your Riot ID during champion select, or look up a champion."}</p>
        </Spot>
      </section>
    </div>
  );
}
