"use client";
import { useParams } from "next/navigation";
import { Header } from "@/components/Header";
import { parseRiotId } from "@/lib/regions";
import { useLang } from "@/components/LangProvider";

/** While a game's analysis loads: a ring that fills and the steps of the analysis lighting up one after another. */
export default function Loading() {
  const { region, riotId } = useParams<{ region: string; riotId: string }>();
  const id = parseRiotId(decodeURIComponent(riotId));
  const fr = useLang() === "fr";
  const steps = fr ? ["Lecture de la partie", "Minute par minute", "Comparaison avec ton rang", "Conseils du coach"] : ["Reading the game", "Minute by minute", "Comparing with your rank", "Coach tips"];
  return (
    <>
      <Header riotId={id ? `${id.name}#${id.tag}` : undefined} region={region} />
      <div className="an-load mx-auto max-w-[1240px] px-3 sm:px-6" role="status">
        <div>
          <div className="an-ring mx-auto">
            <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" className="bg" /><circle cx="60" cy="60" r="52" pathLength="100" className="fg" /></svg>
            <b><svg viewBox="0 0 16 16" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 13.5h12M3.5 10.5l3-3.5 2.5 2 3.5-5" /></svg></b>
          </div>
          <p className="an-title mt-5">{fr ? "Analyse en cours" : "Analysing"}<i>.</i><i>.</i><i>.</i></p>
          <div className="an-steps mt-4">{steps.map((s) => <span key={s}>{s}</span>)}</div>
        </div>
      </div>
    </>
  );
}
