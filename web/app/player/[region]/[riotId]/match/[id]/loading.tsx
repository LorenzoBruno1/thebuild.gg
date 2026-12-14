"use client";
import { useParams } from "next/navigation";
import { Header } from "@/components/Header";
import { parseRiotId } from "@/lib/regions";
import { AnalysisLoading } from "@/components/AnalysisLoader";

/** While a game's analysis loads: the mascot in a ring that fills and the steps of the analysis ticked one after another. */
export default function Loading() {
  const { region, riotId } = useParams<{ region: string; riotId: string }>();
  const id = parseRiotId(decodeURIComponent(riotId));
  return (
    <>
      <Header riotId={id ? `${id.name}#${id.tag}` : undefined} region={region} />
      <AnalysisLoading />
    </>
  );
}
