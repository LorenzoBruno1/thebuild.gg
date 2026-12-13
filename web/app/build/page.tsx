import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ChampionPicker } from "@/components/ChampionPicker";
import { allChampions } from "@/lib/dd";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, breadcrumb } from "@/lib/seo";

const T = dict({
  title: "Champion builds against any team comp",
  description: "Pick a League of Legends champion, add the enemy team, and get the build that fits that comp, with win rates for every option.",
  h1: "Build against any comp",
  lead: "No live game? Pick your champion, then add the enemies you expect.",
  yourChampion: "Your champion",
}, {
  fr: {
    title: "Builds des champions contre n'importe quelle compo",
    description: "Choisis un champion de League of Legends, ajoute l'équipe adverse et obtiens le build adapté à cette compo, avec le taux de victoire de chaque option.",
    h1: "Build contre n'importe quelle compo",
    lead: "Pas de partie en cours ? Choisis ton champion, puis ajoute les adversaires que tu attends.",
    yourChampion: "Ton champion",
  },
});

export async function generateMetadata(): Promise<Metadata> {
  const t = T[await getLang()];
  return { title: t.title, description: t.description, alternates: { canonical: "/build" } };
}

export default async function BuildIndex() {
  const t = T[await getLang()];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-5 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={breadcrumb([["Home", "/"], ["Champions", "/build"]])} />
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.h1}</h1>
        <p className="max-w-2xl text-[15px] text-mute">{t.lead}</p>
        <div className="bg-night p-4 ring-1 ring-line">
          <ChampionPicker champions={allChampions()} hrefTemplate="/build/{id}" label={t.yourChampion} />
        </div>
      </main>
    </>
  );
}
