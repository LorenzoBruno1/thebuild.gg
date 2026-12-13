import { SearchForm } from "@/components/SearchForm";
import { allChampions } from "@/lib/dd";
import { PatchSection, TierSection } from "../Below";
import { drafts, homeData } from "../data";
import { DraftDemo } from "../DraftDemo";
import { Top } from "../parts";
import { Spot } from "../Spot";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** Mock-up L, "Draft": the promise on the left, and on the right a draft you can change to watch the build adapt. */
export default async function MaquetteL() {
  const [d, draft] = await Promise.all([homeData(), drafts()]);
  const fr = d.lang === "fr";
  return (
    <div className="mq mq-l">
      <Top />
      <section className="dd-stage">
        <div className="dd-copy">
          <p className="g-badge rise" style={css({ "--i": 0 })}><i aria-hidden />Patch {d.patchNo} · {d.games} {fr ? "parties analysées" : "games analysed"}</p>
          <h1 className="dd-title rise" style={css({ "--i": 1 })}>{fr ? <>Le <span className="grad-text">build</span> parfait pour chaque situation.</> : <>The perfect <span className="grad-text">build</span> for every situation.</>}</h1>
          <p className="dd-lede rise" style={css({ "--i": 2 })}>{fr ? "Entre ton Riot ID pendant la sélection des champions. On regarde l'équipe d'en face et on te donne les objets qui gagnent contre elle." : "Enter your Riot ID during champion select. We look at the enemy team and give you the items that win against it."}</p>
          <div className="dd-search rise" style={css({ "--i": 3 })}><Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot></div>
          <dl className="dd-stats rise" style={css({ "--i": 4 })}>
            <div><dt>{d.games}</dt><dd>{fr ? "parties analysées" : "games analysed"}</dd></div>
            <div><dt>{allChampions().length}</dt><dd>champions</dd></div>
            <div><dt>{d.patchNo}</dt><dd>{fr ? "patch en cours" : "current patch"}</dd></div>
          </dl>
        </div>
        <div className="dd-demo rise" style={css({ "--i": 2 })}>{draft.champions.length > 0 && <DraftDemo draft={draft} fr={fr} />}</div>
      </section>
      <TierSection d={d} />
      <PatchSection d={d} />
    </div>
  );
}
