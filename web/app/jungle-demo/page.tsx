import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { JungleMap } from "@/components/JungleMap";

// Mock page: how a first clear would be drawn on the jungle map. The routes below are examples, not measured data. Not linked from the site.
export const metadata: Metadata = { title: "Carte de jungle (exemple)", robots: { index: false } };

export default function JungleDemo() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 py-8 sm:px-6">
        <h1 className="hud">Carte de jungle · exemple de chemin</h1>
        <p className="mt-2 text-sm text-mute">Chemins d&apos;exemple pour voir le rendu. Les vrais chemins viendront des parties analysées.</p>
        <div className="mt-8">
          <JungleMap lanes={{ TOP: 0.25, MIDDLE: 0.25, BOTTOM: 0.5 }} best="BOTTOM" laneNames={{ TOP: "Top", MIDDLE: "Mid", BOTTOM: "Bot" }}
            campNames={{ gromp: "Gromp", blue: "Buff bleu", wolves: "Loups", raptors: "Raptors", red: "Buff rouge", krugs: "Krugs", scuttleTop: "Crabe", scuttleBot: "Crabe" }}
            epicNames={{ baron: "Baron Nashor", dragon: "Dragon" }}
            routes={[
              { label: "Départ buff bleu", note: "exemple", camps: ["blue", "gromp", "wolves", "raptors", "red", "krugs", "scuttleBot"] },
              { label: "Départ buff rouge", note: "exemple", camps: ["red", "krugs", "raptors", "wolves", "blue", "gromp", "scuttleTop"] },
              { label: "3 camps puis gank", note: "exemple", camps: ["red", "raptors", "blue", "scuttleTop"] },
            ]} caption="Kills en lane avant 10:00" />
        </div>
      </main>
    </>
  );
}
