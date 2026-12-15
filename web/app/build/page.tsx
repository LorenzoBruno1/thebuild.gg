import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ChampionPicker } from "@/components/ChampionPicker";
import { Faq } from "@/components/Faq";
import { Byline } from "@/components/Byline";
import { allChampions } from "@/lib/dd";
import { GAMES } from "@/lib/brand";
import { dict, fmt } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { JsonLd, SITE, author, breadcrumb } from "@/lib/seo";

const games = fmt("en").n(GAMES);
/** English only. Every answer states what the site does, as on /faq. */
const FAQ = [
  { q: "How are the champion builds made?", a: `From more than ${games} ranked games played at high level (Master and above), read through the Riot Games API: each build is what those players buy on that champion, against whom, and what wins.` },
  { q: "How do I get a build against a team comp?", a: "Pick your champion below, then add the enemy champions you expect: the build updates for that comp, with the win rate and game count of every option." },
  { q: "Why does the build change against a different team comp?", a: "Because the enemy team changes what works. Lots of magic damage, tanks, healers, assassins or heavy crowd control: each of these makes some items better than others." },
  { q: "Can I get the build for my live game instead?", a: "Yes. Type your Riot ID (Name#TAG) in the search bar and pick your server: once your game has started, the site reads both teams and builds for that exact game." },
];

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
  const lang = await getLang();
  const t = T[lang];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-5 px-3 pb-12 pt-6 sm:px-6">
        <JsonLd data={[breadcrumb([["Home", "/"], ["Champions", "/build"]]),
          { "@type": "WebPage", "@id": `${SITE}/build`, url: `${SITE}/build`, name: "Champion builds", author, isPartOf: { "@id": `${SITE}/#website` } }]} />
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.h1}</h1>
        <p className="max-w-2xl text-[15px] text-mute">{t.lead}</p>
        {lang === "en" && <Byline />}
        <div className="bg-night p-4 ring-1 ring-line">
          <ChampionPicker champions={allChampions()} hrefTemplate="/build/{id}" label={t.yourChampion} />
        </div>
        {lang === "en" && <Faq title="Champion builds: questions" items={FAQ} />}
      </main>
    </>
  );
}
