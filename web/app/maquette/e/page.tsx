import { SearchForm } from "@/components/SearchForm";
import { homeData, scenes } from "../data";
import { GenBuild } from "../GenBuild";
import { Top } from "../parts";
import { Spot } from "../Spot";

/** Mock-up E, "Génération": a headline, the search as the page's one bright object, and a build writing itself below. */
export default async function MaquetteE() {
  const [d, list] = await Promise.all([homeData(), scenes()]);
  const fr = d.lang === "fr";
  return (
    <div className="mq mq-e">
      <Top />
      <section className="g-stage">
        <div className="g-grid" aria-hidden />
        <p className="g-badge rise" style={{ "--i": 0 } as React.CSSProperties}><i aria-hidden />Patch {d.patchNo} · {d.games} {fr ? "parties analysées" : "games analysed"}</p>
        <h1 className="g-title rise" style={{ "--i": 1 } as React.CSSProperties}>
          {fr ? <>Le <span className="grad-text">build</span> parfait<br />pour chaque situation.</> : <>The perfect <span className="grad-text">build</span><br />for every situation.</>}
        </h1>
        <div className="g-search rise" style={{ "--i": 2 } as React.CSSProperties}>
          <Spot className="mq-search"><SearchForm variant="hero" morph={false} /></Spot>
        </div>
        <div className="g-link rise" style={{ "--i": 3 } as React.CSSProperties} aria-hidden><i /></div>
        <div className="g-wrap rise" style={{ "--i": 4 } as React.CSSProperties}>
          {list.length > 0 && <GenBuild scenes={list} fr={fr} />}
        </div>
      </section>
    </div>
  );
}
